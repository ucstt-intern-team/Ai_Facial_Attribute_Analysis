from __future__ import annotations

from retinaface import RetinaFace
import base64
import json
import logging
import math
import os
import secrets
import threading
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import cv2
import mediapipe as mp
import numpy as np
from deepface import DeepFace
from deepface.modules.verification import find_threshold as deepface_find_threshold
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel
from supabase import Client, create_client


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]

# Load the shared project environment and the frontend environment file, where
# this repository currently keeps its Supabase credentials. Existing process
# environment variables take priority over all files.
load_dotenv(REPOSITORY_ROOT / ".env", override=False)
load_dotenv(REPOSITORY_ROOT / ".env.local", override=False)
load_dotenv(REPOSITORY_ROOT / "frontend" / ".env", override=False)
load_dotenv(REPOSITORY_ROOT / "frontend" / ".env.local", override=False)

FACE_MODELS = ("Facenet512", "ArcFace")
DEEPFACE_BENCHMARK_MODELS = (
    "VGG-Face", "Facenet", "Facenet512", "ArcFace", "OpenFace",
    "DeepFace", "DeepID", "Dlib", "SFace", "GhostFaceNet",
)
PROFILE_MODEL = "FaceMeshAlign+FaceMeshBlink+Facenet512+ArcFace-v3"
EXPECTED_POSES = ["forward", "left", "right", "up", "down"]
FORWARD_SAMPLE_COUNT = 3
LOGIN_FRAME_COUNT = 24
MAX_LOGIN_UPLOAD_BYTES = 24 * 1024 * 1024
MAX_IMAGE_BYTES = 6 * 1024 * 1024
MAX_VIDEO_SEARCH_IMAGE_BYTES = 8 * 1024 * 1024
MAX_VIDEO_SEARCH_BYTES = 100 * 1024 * 1024
MAX_VIDEO_SEARCH_SECONDS = 120
VIDEO_SEARCH_SAMPLE_INTERVAL_SECONDS = 1.0
MAX_BENCHMARK_UPLOAD_BYTES = 24 * 1024 * 1024
MAX_RECOGNITION_BENCHMARK_IMAGES = 8
MAX_IDENTITY_BENCHMARK_PAIRS = 8
CHALLENGE_TTL_SECONDS = 120


def read_threshold(env_name: str, default: float) -> float:
    try:
        value = float(os.getenv(env_name, str(default)))
    except ValueError as error:
        raise RuntimeError(f"{env_name} must be a positive number no greater than 1.5.") from error
    if not math.isfinite(value) or value <= 0 or value > 1.5:
        raise RuntimeError(f"{env_name} must be a positive number no greater than 1.5.")
    return value


FACE_MATCH_THRESHOLDS = {
    "Facenet512": read_threshold("FACE_MATCH_FACENET512_THRESHOLD", 1.04),
    "ArcFace": read_threshold("FACE_MATCH_ARCFACE_THRESHOLD", 1.13),
}
FACE_SETTING_DEFAULTS: dict[str, Any] = {
    "recognition_detector_backend": "ensemble",
    "recognition_min_face_confidence": 0.0,
    "quality_good_min": 75,
    "quality_fair_min": 45,
    "landmark_detection_confidence": 0.45,
    "blink_min_open_ratio": 0.06,
    "blink_open_ratio_multiplier": 0.88,
    "blink_closed_ratio_multiplier": 0.82,
    "forward_yaw_tolerance": 0.10,
    "forward_pitch_tolerance": 0.055,
    "side_yaw_min": 0.13,
    "vertical_pitch_min": 0.07,
    "embedding_models": list(FACE_MODELS),
    "facenet512_threshold": FACE_MATCH_THRESHOLDS["Facenet512"],
    "arcface_threshold": FACE_MATCH_THRESHOLDS["ArcFace"],
}
FACE_SETTINGS_CACHE_SECONDS = 10

bearer_scheme = HTTPBearer(auto_error=False)
app = FastAPI(title="DeepFaces Face Service", version="2.0.0")
supabase_admin: Client | None = None
challenge_lock = threading.Lock()
face_challenges: dict[str, dict[str, Any]] = {}
attempt_lock = threading.Lock()
attempts_by_key: dict[str, list[float]] = {}
logger = logging.getLogger("deepfaces.face_auth")
face_settings_cache: dict[str, Any] | None = None
face_settings_cache_expires_at = 0.0
face_settings_lock = threading.Lock()


class FaceChallengeRequest(BaseModel):
    email: str


def get_supabase_admin() -> Client:
    global supabase_admin
    if supabase_admin is not None:
        return supabase_admin

    project_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not project_url or not service_key:
        raise HTTPException(status_code=503, detail="Supabase server credentials are not configured.")

    supabase_admin = create_client(project_url, service_key)
    return supabase_admin


def get_face_settings(force_refresh: bool = False) -> dict[str, Any]:
    global face_settings_cache, face_settings_cache_expires_at
    now = time.monotonic()
    with face_settings_lock:
        if not force_refresh and face_settings_cache and face_settings_cache_expires_at > now:
            return {**face_settings_cache, "embedding_models": list(face_settings_cache["embedding_models"])}

    settings = {**FACE_SETTING_DEFAULTS, "embedding_models": list(FACE_MODELS)}
    try:
        response = (
            get_supabase_admin()
            .table("face_system_settings")
            .select("*")
            .eq("id", True)
            .maybe_single()
            .execute()
        )
        row = response.data or {}
        settings.update({key: row[key] for key in FACE_SETTING_DEFAULTS if key in row})
        models = settings.get("embedding_models")
        if not isinstance(models, list) or not models or any(model not in FACE_MODELS for model in models):
            raise ValueError("Invalid embedding model settings")
        selected_models = set(models)
        settings["embedding_models"] = [model for model in FACE_MODELS if model in selected_models]
        for key in ("facenet512_threshold", "arcface_threshold"):
            value = float(settings[key])
            if not math.isfinite(value) or value <= 0 or value > 1.5:
                raise ValueError(f"Invalid {key} setting")
            settings[key] = value
        for key in ("recognition_min_face_confidence", "landmark_detection_confidence"):
            value = float(settings[key])
            if not math.isfinite(value) or value < 0 or value > 1:
                raise ValueError(f"Invalid {key} setting")
            settings[key] = value
        for key in ("blink_min_open_ratio", "blink_open_ratio_multiplier", "blink_closed_ratio_multiplier"):
            value = float(settings[key])
            if not math.isfinite(value) or value <= 0 or value > 1:
                raise ValueError(f"Invalid {key} setting")
            settings[key] = value
        if settings["blink_closed_ratio_multiplier"] >= settings["blink_open_ratio_multiplier"]:
            raise ValueError("The closed-eye ratio must be lower than the open-eye ratio")
        if settings["recognition_detector_backend"] not in {"ensemble", "retinaface", "mediapipe", "opencv"}:
            raise ValueError("Invalid recognition detector backend setting")
        if not (0 <= int(settings["quality_fair_min"]) < int(settings["quality_good_min"]) <= 100):
            raise ValueError("Invalid face-quality thresholds")
        for key in ("forward_yaw_tolerance", "forward_pitch_tolerance", "side_yaw_min", "vertical_pitch_min"):
            value = float(settings[key])
            if not math.isfinite(value) or value <= 0 or value > 0.5:
                raise ValueError(f"Invalid {key} setting")
            settings[key] = value
    except Exception as error:
        logger.warning("Could not load face settings; using the last valid/default configuration: %s", error)
        with face_settings_lock:
            if face_settings_cache:
                return {**face_settings_cache, "embedding_models": list(face_settings_cache["embedding_models"])}
        settings = {**FACE_SETTING_DEFAULTS, "embedding_models": list(FACE_MODELS)}

    with face_settings_lock:
        face_settings_cache = settings
        face_settings_cache_expires_at = now + FACE_SETTINGS_CACHE_SECONDS
    return {**settings, "embedding_models": list(settings["embedding_models"])}


def profile_model_for(model_names: list[str]) -> str:
    canonical_models = tuple(model for model in FACE_MODELS if model in set(model_names))
    if canonical_models == FACE_MODELS:
        return PROFILE_MODEL
    return f"FaceMeshAlign+FaceMeshBlink+{'+'.join(canonical_models)}-v4"


def require_benchmark_key(benchmark_key: str | None) -> None:
    expected_key = os.getenv("FACE_BENCHMARK_API_KEY")
    if not expected_key:
        raise HTTPException(status_code=503, detail="The model benchmark service is not configured.")
    if not benchmark_key or not secrets.compare_digest(benchmark_key, expected_key):
        raise HTTPException(status_code=401, detail="Not authorized to run model benchmarks.")


def parse_benchmark_list(raw_value: str, label: str) -> list[Any]:
    try:
        value = json.loads(raw_value)
    except (json.JSONDecodeError, TypeError) as error:
        raise HTTPException(status_code=400, detail=f"The {label} list is invalid.") from error
    if not isinstance(value, list):
        raise HTTPException(status_code=400, detail=f"The {label} list is invalid.")
    return value


def decode_benchmark_upload(upload: UploadFile, total_bytes: int) -> tuple[np.ndarray, int]:
    """Decode a benchmark sample without applying live-camera frame rules.

    Benchmark inputs are uploaded test photos, not camera/liveness frames.
    Keep their validation isolated so changing benchmark behavior cannot
    change the runtime face-recognition camera pipeline.
    """
    if upload.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=415, detail="Benchmark images must be JPEG, PNG, or WebP.")

    raw_image = upload.file.read(MAX_IMAGE_BYTES + 1)
    if not raw_image or len(raw_image) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Each benchmark image must be no larger than 6 MB.")

    next_total = total_bytes + len(raw_image)
    if next_total > MAX_BENCHMARK_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The benchmark upload must be no larger than 24 MB total.")

    image = cv2.imdecode(np.frombuffer(raw_image, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise HTTPException(status_code=400, detail="A benchmark image could not be decoded. Use a valid JPEG, PNG, or WebP file.")

    height, width = image.shape[:2]
    if width < 64 or height < 64 or width > 4096 or height > 4096:
        raise HTTPException(status_code=422, detail="Benchmark images must be between 64×64 and 4096×4096 pixels.")

    return image, next_total


def enforce_rate_limit(key: str, limit: int) -> None:
    now = time.monotonic()
    window_start = now - 15 * 60
    with attempt_lock:
        recent = [stamp for stamp in attempts_by_key.get(key, []) if stamp > window_start]
        if len(recent) >= limit:
            attempts_by_key[key] = recent
            raise HTTPException(status_code=429, detail="Too many attempts. Wait a few minutes and try again.")
        recent.append(now)
        attempts_by_key[key] = recent


def authenticated_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> tuple[str, Client]:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="A Supabase access token is required.")

    client = get_supabase_admin()
    try:
        response = client.auth.get_user(credentials.credentials)
        user = response.user
    except Exception as error:
        raise HTTPException(status_code=401, detail="The Supabase access token is invalid or expired.") from error

    if user is None:
        raise HTTPException(status_code=401, detail="The Supabase access token is invalid or expired.")
    return str(user.id), client


def decode_image(raw_image: bytes) -> np.ndarray:
    if not raw_image or len(raw_image) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Each camera frame must be between 1 byte and 6 MB.")
    image = cv2.imdecode(np.frombuffer(raw_image, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise HTTPException(status_code=400, detail="A camera frame could not be decoded as an image.")
    height, width = image.shape[:2]
    if width < 320 or height < 240 or width > 4096 or height > 4096:
        raise HTTPException(status_code=422, detail="Use a camera frame between 320×240 and 4096×4096 pixels.")
    return image


def face_pose_features(
    image: np.ndarray,
    pose_name: str,
    detector: Any | None = None,
    min_detection_confidence: float = 0.45,
) -> tuple[float, float, tuple[int, int, int, int], float, float]:
    if detector is None:
        with mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=2,
            refine_landmarks=True,
            min_detection_confidence=min_detection_confidence,
        ) as face_mesh:
            result = face_mesh.process(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
    else:
        result = detector.process(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))

    faces = result.multi_face_landmarks or []
    if not faces:
        raise HTTPException(
            status_code=422,
            detail=f"No face detected in the {pose_name} frame. Keep your full face in view and use brighter light.",
        )
    if len(faces) > 1:
        raise HTTPException(status_code=422, detail=f"More than one face detected in the {pose_name} frame.")

    points = faces[0].landmark
    eye_a, eye_b = points[33], points[263]
    nose, chin = points[1], points[152]
    eye_center_x = (eye_a.x + eye_b.x) / 2
    eye_center_y = (eye_a.y + eye_b.y) / 2
    eye_width = abs(eye_b.x - eye_a.x)
    face_height = abs(chin.y - eye_center_y)
    if eye_width < 0.04 or face_height < 0.08:
        raise HTTPException(status_code=422, detail=f"Move closer to the camera for the {pose_name} frame.")

    # The browser mirrors each frame, so the pose directions match the user's view.
    yaw_offset = (nose.x - eye_center_x) / eye_width
    pitch_ratio = (nose.y - eye_center_y) / face_height

    image_height, image_width = image.shape[:2]
    landmark_x = [point.x * image_width for point in points]
    landmark_y = [point.y * image_height for point in points]
    pad_x = max(8, int((max(landmark_x) - min(landmark_x)) * 0.16))
    pad_y = max(8, int((max(landmark_y) - min(landmark_y)) * 0.16))
    face_box = (
        max(0, int(min(landmark_x)) - pad_x),
        max(0, int(min(landmark_y)) - pad_y),
        min(image_width, int(max(landmark_x)) + pad_x),
        min(image_height, int(max(landmark_y)) + pad_y),
    )

    eye_points = sorted((eye_a, eye_b), key=lambda point: point.x)
    eye_dx = (eye_points[1].x - eye_points[0].x) * image_width
    eye_dy = (eye_points[1].y - eye_points[0].y) * image_height
    rotation_degrees = math.degrees(math.atan2(eye_dy, eye_dx))

    def pixel_distance(index_a: int, index_b: int) -> float:
        point_a, point_b = points[index_a], points[index_b]
        return math.hypot((point_a.x - point_b.x) * image_width, (point_a.y - point_b.y) * image_height)

    left_eye_width = pixel_distance(33, 133)
    right_eye_width = pixel_distance(362, 263)
    if left_eye_width < 1 or right_eye_width < 1:
        raise HTTPException(status_code=422, detail=f"Keep both eyes visible in the {pose_name} frame.")
    left_eye_ratio = (pixel_distance(160, 144) + pixel_distance(158, 153)) / (2 * left_eye_width)
    right_eye_ratio = (pixel_distance(385, 380) + pixel_distance(387, 373)) / (2 * right_eye_width)
    eye_ratio = (left_eye_ratio + right_eye_ratio) / 2
    return float(yaw_offset), float(pitch_ratio), face_box, rotation_degrees, float(eye_ratio)


def validate_pose(
    pose_name: str,
    yaw_offset: float,
    pitch_ratio: float,
    forward_yaw: float,
    forward_pitch: float,
    settings: dict[str, Any] | None = None,
) -> None:
    active_settings = settings or FACE_SETTING_DEFAULTS
    valid = {
        "forward": (
            abs(yaw_offset - forward_yaw) <= active_settings["forward_yaw_tolerance"]
            and abs(pitch_ratio - forward_pitch) <= active_settings["forward_pitch_tolerance"]
        ),
        "left": yaw_offset <= forward_yaw - active_settings["side_yaw_min"],
        "right": yaw_offset >= forward_yaw + active_settings["side_yaw_min"],
        "up": pitch_ratio <= forward_pitch - active_settings["vertical_pitch_min"],
        "down": pitch_ratio >= forward_pitch + active_settings["vertical_pitch_min"],
    }[pose_name]
    if not valid:
        directions = {
            "forward": "Look straight at the camera.",
            "left": "Turn your face to your left.",
            "right": "Turn your face to your right.",
            "up": "Tilt your face upward.",
            "down": "Tilt your face downward.",
        }
        raise HTTPException(status_code=422, detail=f"Pose not recognized. {directions[pose_name]}")


def aligned_face_crop(image: np.ndarray, face_box: tuple[int, int, int, int], angle: float) -> np.ndarray:
    x0, y0, x1, y1 = face_box
    crop = image[y0:y1, x0:x1]
    if crop.size == 0:
        raise HTTPException(status_code=422, detail="Could not crop the face. Center it in the green guide and try again.")
    height, width = crop.shape[:2]
    transform = cv2.getRotationMatrix2D((width / 2, height / 2), angle, 1.0)
    return cv2.warpAffine(crop, transform, (width, height), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def validate_blink(eye_ratios: list[float], settings: dict[str, Any] | None = None) -> tuple[int, float]:
    active_settings = settings or FACE_SETTING_DEFAULTS
    open_baseline = float(np.percentile(eye_ratios, 75))
    if not math.isfinite(open_baseline) or open_baseline < active_settings["blink_min_open_ratio"]:
        raise HTTPException(status_code=422, detail="Keep both eyes open and visible, then try face verification again.")
    open_limit = open_baseline * active_settings["blink_open_ratio_multiplier"]
    closed_limit = open_baseline * active_settings["blink_closed_ratio_multiplier"]
    closed_indices = [index for index, ratio in enumerate(eye_ratios) if ratio <= closed_limit]
    for closed_index in closed_indices:
        opened_before = any(ratio >= open_limit for ratio in eye_ratios[:closed_index])
        opened_after = any(ratio >= open_limit for ratio in eye_ratios[closed_index + 1 :])
        if opened_before and opened_after:
            return closed_index, open_limit
    raise HTTPException(
        status_code=422,
        detail="No complete blink was detected in the camera sequence. Keep your head still and blink slowly once while the frame counter is running.",
    )


def embeddings_for(face_crop: np.ndarray, model_names: list[str] | tuple[str, ...] = FACE_MODELS) -> dict[str, np.ndarray]:
    vectors: dict[str, np.ndarray] = {}
    for model_name in model_names:
        try:
            rows: list[dict[str, Any]] = DeepFace.represent(
                img_path=cv2.flip(face_crop, 1),
                model_name=model_name,
                detector_backend="skip",
                enforce_detection=False,
                align=False,
            )
        except Exception as error:
            logger.exception("Embedding generation failed for model=%s", model_name)
            raise HTTPException(status_code=422, detail="Face matching could not process the frame. Improve the lighting and capture again.") from error
        if len(rows) != 1 or not rows[0].get("embedding"):
            raise HTTPException(status_code=422, detail="The frame must contain exactly one face.")
        vector = np.asarray(rows[0]["embedding"], dtype=np.float32)
        magnitude = float(np.linalg.norm(vector))
        if not magnitude or not np.isfinite(vector).all():
            raise HTTPException(status_code=422, detail="The face features could not be normalized.")
        vectors[model_name] = vector / magnitude
    return vectors


def consume_face_challenge(challenge_id: str, normalized_email: str) -> None:
    with challenge_lock:
        challenge = face_challenges.pop(challenge_id, None)
    if not challenge or challenge["expires_at"] <= time.monotonic() or challenge["email"] != normalized_email:
        raise HTTPException(status_code=400, detail="Face check expired or invalid. Start a new camera check.")



@app.get("/health")
def health() -> dict[str, Any]:
    settings = get_face_settings()
    return {
        "status": "ok",
        "models": settings["embedding_models"],
        "profile_model": profile_model_for(settings["embedding_models"]),
    }


@app.post("/face/challenge")
def create_face_login_challenge(payload: FaceChallengeRequest, request: Request) -> dict[str, Any]:
    normalized_email = str(payload.email).strip().lower()
    if len(normalized_email) > 150 or "@" not in normalized_email:
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    enforce_rate_limit(f"challenge:email:{normalized_email}", 12)
    client_ip = request.headers.get("x-forwarded-for", "").split(",", 1)[0].strip()
    enforce_rate_limit(f"challenge:ip:{client_ip or 'unknown'}", 40)
    now = time.monotonic()
    challenge_id = secrets.token_urlsafe(32)
    with challenge_lock:
        expired = [key for key, value in face_challenges.items() if value["expires_at"] <= now]
        for key in expired:
            face_challenges.pop(key, None)
        face_challenges[challenge_id] = {"email": normalized_email, "expires_at": now + CHALLENGE_TTL_SECONDS}
    return {"challenge_id": challenge_id, "expires_in_seconds": CHALLENGE_TTL_SECONDS}


@app.post("/face/enroll")
def enroll_face(
    poses: str = Form(...),
    frames: list[UploadFile] = File(...),
    forward_samples: list[UploadFile] = File(...),
    identity: tuple[str, Client] = Depends(authenticated_user),
) -> dict[str, Any]:
    user_id, supabase = identity
    settings = get_face_settings()
    model_names = settings["embedding_models"]
    profile_model = profile_model_for(model_names)
    enforce_rate_limit(f"enroll:user:{user_id}", 8)
    try:
        submitted_poses = json.loads(poses)
    except (json.JSONDecodeError, TypeError) as error:
        raise HTTPException(status_code=400, detail="The requested pose list is invalid.") from error
    if submitted_poses != EXPECTED_POSES or len(frames) != len(EXPECTED_POSES):
        raise HTTPException(status_code=400, detail="Submit one frame for each required pose, in the requested order.")
    if len(forward_samples) != FORWARD_SAMPLE_COUNT:
        raise HTTPException(status_code=400, detail="Capture three forward-facing frames to finish enrollment.")

    pose_features: dict[str, tuple[float, float, tuple[int, int, int, int], float, float]] = {}
    decoded_frames: dict[str, np.ndarray] = {}
    for pose_name, frame in zip(EXPECTED_POSES, frames, strict=True):
        if frame.content_type not in {"image/jpeg", "image/png", "image/webp"}:
            raise HTTPException(status_code=415, detail=f"The {pose_name} frame must be JPEG, PNG, or WebP.")
        image = decode_image(frame.file.read(MAX_IMAGE_BYTES + 1))
        pose_features[pose_name] = face_pose_features(
            image, pose_name, min_detection_confidence=settings["landmark_detection_confidence"]
        )
        decoded_frames[pose_name] = image

    forward_yaw, forward_pitch, _, _, _ = pose_features["forward"]
    for pose_name in EXPECTED_POSES:
        yaw, pitch, _, _, _ = pose_features[pose_name]
        validate_pose(pose_name, yaw, pitch, forward_yaw, forward_pitch, settings)

    model_samples: dict[str, list[np.ndarray]] = {model_name: [] for model_name in model_names}
    for index, sample in enumerate(forward_samples, start=1):
        if sample.content_type not in {"image/jpeg", "image/png", "image/webp"}:
            raise HTTPException(status_code=415, detail=f"Forward sample {index} must be JPEG, PNG, or WebP.")
        image = decode_image(sample.file.read(MAX_IMAGE_BYTES + 1))
        yaw, pitch, face_box, angle, _ = face_pose_features(
            image, "forward", min_detection_confidence=settings["landmark_detection_confidence"]
        )
        validate_pose("forward", yaw, pitch, forward_yaw, forward_pitch, settings)
        crop = aligned_face_crop(image, face_box, angle)
        for model_name, vector in embeddings_for(crop, model_names).items():
            model_samples[model_name].append(vector)

    profile_vectors: dict[str, list[float]] = {}
    for model_name, samples in model_samples.items():
        average = np.mean(np.stack(samples), axis=0)
        magnitude = float(np.linalg.norm(average))
        if not magnitude or not np.isfinite(average).all():
            raise HTTPException(status_code=422, detail="The face profile could not be normalized. Capture again in steady light.")
        profile_vectors[model_name] = (average / magnitude).astype(float).tolist()

    try:
        supabase.table("face_profiles").upsert(
            {"user_id": user_id, "embeddings": profile_vectors, "model": profile_model},
            on_conflict="user_id",
        ).execute()
        supabase.table("users").update({"face_enrolled_at": datetime.now(timezone.utc).isoformat()}).eq("auth_user_id", user_id).execute()
    except Exception as error:
        logger.exception("Could not save a face profile")
        raise HTTPException(status_code=502, detail="The face profile could not be saved to Supabase.") from error

    return {
        "message": f"Face profile enrolled. Three forward samples were averaged for {len(profile_vectors)} active face model(s).",
        "model": profile_model,
        "verified_poses": EXPECTED_POSES,
        "embedding_count": len(profile_vectors),
    }


@app.post("/face/match")
def match_enrolled_faces(
    file: UploadFile = File(...),
    identity: tuple[str, Client] = Depends(authenticated_user),
) -> dict[str, Any]:
    """Compare an image only with the authenticated user's enrolled template."""
    user_id, supabase = identity
    enforce_rate_limit(f"face-match:user:{user_id}", 30)
    if file.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=415, detail="Choose a JPEG, PNG, or WebP image.")

    image = decode_image(file.file.read(MAX_IMAGE_BYTES + 1))
    settings = get_face_settings()
    model_names = settings["embedding_models"]
    active_profile_model = profile_model_for(model_names)
    _, _, face_box, angle, _ = face_pose_features(
        image,
        "matching image",
        min_detection_confidence=settings["landmark_detection_confidence"],
    )
    query_vectors = embeddings_for(aligned_face_crop(image, face_box, angle), model_names)
    thresholds = {
        "Facenet512": settings["facenet512_threshold"],
        "ArcFace": settings["arcface_threshold"],
    }

    try:
        profile_response = (
            supabase.table("face_profiles")
            .select("embeddings,model")
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )
        profile = profile_response.data
        user_response = (
            supabase.table("users")
            .select("name,email")
            .eq("auth_user_id", user_id)
            .maybe_single()
            .execute()
        )
        user = user_response.data or {}
    except Exception as error:
        logger.exception("Could not read the authenticated user's face profile")
        raise HTTPException(status_code=502, detail="Your enrolled face profile could not be loaded.") from error

    if not profile:
        raise HTTPException(status_code=404, detail="Your account does not have an enrolled face profile yet.")
    if profile.get("model") != active_profile_model:
        raise HTTPException(status_code=409, detail="Your enrolled face profile uses an older model. Re-enroll your face before matching.")

    stored_vectors = profile.get("embeddings")
    if not isinstance(stored_vectors, dict):
        raise HTTPException(status_code=409, detail="Your enrolled face profile is incomplete. Re-enroll your face before matching.")

    distances: dict[str, float] = {}
    similarity_scores: list[float] = []
    for model_name in model_names:
        stored = stored_vectors.get(model_name)
        if not isinstance(stored, list) or len(stored) != len(query_vectors[model_name]):
            raise HTTPException(status_code=409, detail="Your enrolled face profile is incomplete. Re-enroll your face before matching.")
        stored_vector = np.asarray(stored, dtype=np.float32)
        magnitude = float(np.linalg.norm(stored_vector))
        if not np.isfinite(stored_vector).all() or not math.isfinite(magnitude) or magnitude <= 0:
            raise HTTPException(status_code=409, detail="Your enrolled face profile is invalid. Re-enroll your face before matching.")
        stored_vector = stored_vector / magnitude
        distance = float(np.linalg.norm(stored_vector - query_vectors[model_name]))
        distances[model_name] = distance
        similarity_scores.append(max(0.0, min(1.0, 1.0 - distance * distance / 2.0)) * 100)

    return {
        "name": user.get("name") or "Your enrolled profile",
        "email": user.get("email") or "",
        "matched": all(distances[name] <= thresholds[name] for name in model_names),
        "similarity_score_pct": round(sum(similarity_scores) / len(similarity_scores), 1),
        "model": active_profile_model,
        "compared_models": model_names,
        "model_distances": {name: round(value, 4) for name, value in distances.items()},
        "thresholds": {name: thresholds[name] for name in model_names},
        "score_note": "Similarity is a ranking score, not a probability or proof of identity.",
    }


def face_region_from_landmarks(
    image: np.ndarray,
    face_landmarks: Any,
) -> tuple[int, int, int, int, float]:
    """Get a padded face crop and eye-line rotation from MediaPipe landmarks."""
    image_height, image_width = image.shape[:2]
    points = face_landmarks.landmark
    landmark_x = [point.x * image_width for point in points]
    landmark_y = [point.y * image_height for point in points]
    pad_x = max(8, int((max(landmark_x) - min(landmark_x)) * 0.16))
    pad_y = max(8, int((max(landmark_y) - min(landmark_y)) * 0.16))
    x0 = max(0, int(min(landmark_x)) - pad_x)
    y0 = max(0, int(min(landmark_y)) - pad_y)
    x1 = min(image_width, int(max(landmark_x)) + pad_x)
    y1 = min(image_height, int(max(landmark_y)) + pad_y)
    eye_a, eye_b = sorted((points[33], points[263]), key=lambda point: point.x)
    eye_dx = (eye_b.x - eye_a.x) * image_width
    eye_dy = (eye_b.y - eye_a.y) * image_height
    angle = math.degrees(math.atan2(eye_dy, eye_dx))
    return x0, y0, x1, y1, angle

def detect_all_group_faces(
    image: np.ndarray,
    threshold: float = 0.5,
) -> list[dict[str, Any]]:

    detections = RetinaFace.detect_faces(
        img_path=image,
        threshold=threshold,
    )

    if not isinstance(detections, dict):
        return []

    height, width = image.shape[:2]
    results = []

    for face_id, detection in detections.items():

        x0, y0, x1, y1 = detection["facial_area"]

        x0 = max(0, int(x0))
        y0 = max(0, int(y0))
        x1 = min(width, int(x1))
        y1 = min(height, int(y1))

        if x1 <= x0 or y1 <= y0:
            continue

        results.append({
            "face_id": face_id,
            "bounding_box": {
                "x": x0,
                "y": y0,
                "width": x1 - x0,
                "height": y1 - y0,
            },
            "confidence": float(detection["score"]),
        })

    return results

@app.post("/face/match-group")
def match_face_in_group_photo(
    target_file: UploadFile = File(...),
    group_file: UploadFile = File(...),
    identity: tuple[str, Client] = Depends(authenticated_user),
) -> dict[str, Any]:
    """Find a target face in a group photo without consulting enrollment data."""
    user_id, _ = identity
    enforce_rate_limit(f"face-group-match:user:{user_id}", 20)
    accepted_types = {"image/jpeg", "image/png", "image/webp"}
    if target_file.content_type not in accepted_types or group_file.content_type not in accepted_types:
        raise HTTPException(status_code=415, detail="Both images must be JPEG, PNG, or WebP.")

    target_image = decode_image(target_file.file.read(MAX_IMAGE_BYTES + 1))
    group_image = decode_image(group_file.file.read(MAX_IMAGE_BYTES + 1))
    settings = get_face_settings()
    model_names = settings["embedding_models"]
    profile_model = profile_model_for(model_names)

    _, _, target_box, target_angle, _ = face_pose_features(
        target_image,
        "single-person image",
        min_detection_confidence=settings["landmark_detection_confidence"],
    )
    target_vectors = embeddings_for(aligned_face_crop(target_image, target_box, target_angle), model_names)

    # Detect all faces using RetinaFace
    group_faces = detect_all_group_faces(
        group_image,
        threshold=0.5,
)

    if not group_faces:
        raise HTTPException(
            status_code=422,
            detail="No faces were found in the group photo."
    )

    logger.info(
        "Total detected faces: %s",
        len(group_faces)
)

    thresholds = {
        "Facenet512": settings["facenet512_threshold"],
        "ArcFace": settings["arcface_threshold"],
    }
    height, width = group_image.shape[:2]
    ranked_faces: list[dict[str, Any]] = []
    skipped_face_count = 0
    for face_index, face in enumerate(group_faces, start=1):
        box = face["bounding_box"]
        x0 = box["x"]
        y0 = box["y"]
        x1 = x0 + box["width"]
        y1 = y0 + box["height"]
        angle = 0.0
         # Skip extremely small face regions
        if x1 - x0 < 20 or y1 - y0 < 20:
            skipped_face_count += 1
            continue
        try:
            group_vectors = embeddings_for(aligned_face_crop(group_image, (x0, y0, x1, y1), angle), model_names)
        except HTTPException:
            skipped_face_count += 1
            continue

        distances: dict[str, float] = {}
        scores: list[float] = []
        for model_name in model_names:
            distance = float(np.linalg.norm(target_vectors[model_name] - group_vectors[model_name]))
            distances[model_name] = distance
            scores.append(max(0.0, min(1.0, 1.0 - distance * distance / 2.0)) * 100)
        ranked_faces.append({
            "face_index": face_index,
            "bounding_box": {"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0},
            "similarity_score_pct": round(sum(scores) / len(scores), 1),
            "model_distances": {name: round(value, 4) for name, value in distances.items()},
            "thresholds": {name: thresholds[name] for name in model_names},
            "is_match": all(distances[name] <= thresholds[name] for name in model_names),
        })

    ranked_faces.sort(key=lambda face: face["similarity_score_pct"], reverse=True)
    return {
        "model": profile_model,
        "compared_models": model_names,
        "group_image_width": width,
        "group_image_height": height,
        "face_count": len(group_faces),
        "compared_face_count": len(ranked_faces),
        "skipped_face_count": skipped_face_count,
        "match_count": sum(1 for face in ranked_faces if face["is_match"]),
        "faces": ranked_faces,
        "score_note": "Similarity is a ranking score, not a probability or proof of identity.",
    }


@app.post("/video/search")
def search_video_for_face(
    reference_image: UploadFile = File(...),
    video_file: UploadFile = File(...),
    face_api_secret: str | None = Header(default=None, alias="X-Face-API-Secret"),
    identity: tuple[str, Client] = Depends(authenticated_user),
) -> dict[str, Any]:
    """Compare a reference face with sampled video frames for the signed-in user."""
    expected_secret = os.getenv("FACE_API_SECRET")
    if not expected_secret:
        raise HTTPException(status_code=503, detail="The video search service is not configured.")
    if not face_api_secret or not secrets.compare_digest(face_api_secret, expected_secret):
        raise HTTPException(status_code=401, detail="Not authorized to run video search.")

    user_id, _ = identity
    enforce_rate_limit(f"video-search:user:{user_id}", 10)

    accepted_image_types = {"image/jpeg", "image/png"}
    accepted_video_types = {"video/mp4", "video/quicktime", "video/x-msvideo"}
    if reference_image.content_type not in accepted_image_types:
        raise HTTPException(status_code=415, detail="Choose a JPG or PNG reference image.")
    if video_file.content_type not in accepted_video_types:
        raise HTTPException(status_code=415, detail="Choose an MP4, MOV, or AVI video.")

    raw_reference = reference_image.file.read(MAX_VIDEO_SEARCH_IMAGE_BYTES + 1)
    if not raw_reference or len(raw_reference) > MAX_VIDEO_SEARCH_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="The reference image must be no larger than 8 MB.")
    reference = cv2.imdecode(np.frombuffer(raw_reference, dtype=np.uint8), cv2.IMREAD_COLOR)
    if reference is None:
        raise HTTPException(status_code=400, detail="The reference image could not be decoded.")
    image_height, image_width = reference.shape[:2]
    if min(image_width, image_height) < 64 or max(image_width, image_height) > 4096:
        raise HTTPException(status_code=422, detail="The reference image must be between 64×64 and 4096×4096 pixels.")

    settings = get_face_settings()
    model_names = settings["embedding_models"]
    if not model_names:
        raise HTTPException(status_code=503, detail="No face embedding model is enabled.")
    _, _, reference_box, reference_angle, _ = face_pose_features(
        reference,
        "reference image",
        min_detection_confidence=settings["landmark_detection_confidence"],
    )
    reference_crop = aligned_face_crop(reference, reference_box, reference_angle)
    reference_vectors = embeddings_for(reference_crop, model_names)
    thresholds = {
        name: float(settings["facenet512_threshold" if name == "Facenet512" else "arcface_threshold"])
        for name in model_names
    }

    suffix = Path(video_file.filename or "video.mp4").suffix.lower()
    if suffix not in {".mp4", ".mov", ".avi"}:
        suffix = {"video/quicktime": ".mov", "video/x-msvideo": ".avi"}.get(video_file.content_type, ".mp4")
    temporary_path: Path | None = None
    capture: cv2.VideoCapture | None = None
    try:
        with tempfile.NamedTemporaryFile(prefix="deepfaces-video-", suffix=suffix, delete=False) as temp_file:
            temporary_path = Path(temp_file.name)
            total_bytes = 0
            while True:
                chunk = video_file.file.read(1024 * 1024)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > MAX_VIDEO_SEARCH_BYTES:
                    raise HTTPException(status_code=413, detail="The video must be no larger than 100 MB.")
                temp_file.write(chunk)

        if total_bytes == 0:
            raise HTTPException(status_code=400, detail="The uploaded video is empty.")

        capture = cv2.VideoCapture(str(temporary_path))
        if not capture.isOpened():
            raise HTTPException(status_code=415, detail="The video format could not be opened. Try an MP4, MOV, or AVI file.")
        fps = float(capture.get(cv2.CAP_PROP_FPS))
        total_frames = int(capture.get(cv2.CAP_PROP_FRAME_COUNT))
        if not math.isfinite(fps) or fps <= 0 or total_frames <= 0:
            raise HTTPException(status_code=422, detail="The video duration could not be read. Try exporting it as a standard MP4.")
        duration = total_frames / fps
        if not math.isfinite(duration) or duration <= 0:
            raise HTTPException(status_code=422, detail="The uploaded video has an invalid duration.")
        if duration > MAX_VIDEO_SEARCH_SECONDS:
            raise HTTPException(status_code=422, detail="Videos must be 120 seconds or shorter.")

        sample_count = max(1, math.ceil(duration / VIDEO_SEARCH_SAMPLE_INTERVAL_SECONDS))
        matches: list[dict[str, Any]] = []
        sampled_frames = 0
        processed_faces = 0
        min_confidence = float(settings["landmark_detection_confidence"])

        with mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=20,
            refine_landmarks=True,
            min_detection_confidence=min_confidence,
        ) as detector:
            for sample_index in range(sample_count):
                timestamp = min(sample_index * VIDEO_SEARCH_SAMPLE_INTERVAL_SECONDS, max(0.0, duration - 1.0 / fps))
                frame_number = min(int(round(timestamp * fps)), total_frames - 1)
                capture.set(cv2.CAP_PROP_POS_FRAMES, frame_number)
                ok, frame = capture.read()
                if not ok or frame is None:
                    continue
                sampled_frames += 1
                detection = detector.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
                landmarks_list = detection.multi_face_landmarks or []
                processed_faces += len(landmarks_list)

                for face_index, landmarks in enumerate(landmarks_list):
                    x0, y0, x1, y1, angle = face_region_from_landmarks(frame, landmarks)
                    if x1 - x0 < 48 or y1 - y0 < 48:
                        continue
                    try:
                        crop = aligned_face_crop(frame, (x0, y0, x1, y1), angle)
                        current_vectors = embeddings_for(crop, model_names)
                    except HTTPException as error:
                        logger.info("Skipped a video face at %.2fs: %s", timestamp, error.detail)
                        continue

                    distances = {
                        name: float(np.linalg.norm(reference_vectors[name] - current_vectors[name]))
                        for name in model_names
                    }
                    if not all(distances[name] <= thresholds[name] for name in model_names):
                        continue

                    preview_crop = frame[y0:y1, x0:x1]
                    encoded_ok, encoded_crop = cv2.imencode(
                        ".jpg", preview_crop, [cv2.IMWRITE_JPEG_QUALITY, 82]
                    )
                    face_image = (
                        "data:image/jpeg;base64," + base64.b64encode(encoded_crop.tobytes()).decode("ascii")
                        if encoded_ok else None
                    )
                    matches.append({
                        "timestamp": round(timestamp, 3),
                        "face_index": face_index,
                        "distance": round(sum(distances.values()) / len(distances), 6),
                        "distances": {name: round(value, 6) for name, value in distances.items()},
                        "bounding_box": {
                            "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0,
                        },
                        "face_image": face_image,
                        "status": "potential_match",
                    })

        matches.sort(key=lambda item: (item["timestamp"], item["face_index"]))
        return {
            "success": True,
            "found": bool(matches),
            "message": (
                f"Found {len(matches)} potential matching appearance(s)."
                if matches else "No face passed the configured model thresholds."
            ),
            "model": model_names,
            "thresholds": thresholds,
            "video_duration": round(duration, 3),
            "sample_interval_seconds": VIDEO_SEARCH_SAMPLE_INTERVAL_SECONDS,
            "sampled_frames": sampled_frames,
            "processed_faces": processed_faces,
            "match_count": len(matches),
            "matches": matches,
            "search_note": "Potential matches pass every enabled model's distance threshold. Lower distance indicates closer embeddings; results are not proof of identity.",
        }
    finally:
        if capture is not None:
            capture.release()
        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)


@app.post("/face/verify")
def verify_face_login(
    request: Request,
    email: str = Form(...),
    challenge_id: str = Form(...),
    frames: list[UploadFile] = File(...),
) -> dict[str, Any]:
    settings = get_face_settings()
    model_names = settings["embedding_models"]
    profile_model = profile_model_for(model_names)
    normalized_email = str(email).strip().lower()
    if len(normalized_email) > 150 or "@" not in normalized_email:
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    client_ip = request.headers.get("x-forwarded-for", "").split(",", 1)[0].strip()
    enforce_rate_limit(f"verify:ip:{client_ip or 'unknown'}", 60)
    enforce_rate_limit(f"verify:email:{normalized_email}", 10)
    consume_face_challenge(challenge_id, normalized_email)

    if len(frames) != LOGIN_FRAME_COUNT:
        raise HTTPException(status_code=400, detail=f"Capture {LOGIN_FRAME_COUNT} forward-facing frames while blinking once.")

    images: list[np.ndarray] = []
    face_data: list[tuple[tuple[int, int, int, int], float, float]] = []
    total_bytes = 0
    with mp.solutions.face_mesh.FaceMesh(
        static_image_mode=True,
        max_num_faces=2,
        refine_landmarks=True,
        min_detection_confidence=settings["landmark_detection_confidence"],
    ) as detector:
        for frame in frames:
            if frame.content_type not in {"image/jpeg", "image/png", "image/webp"}:
                raise HTTPException(status_code=415, detail="Camera frames must be JPEG, PNG, or WebP.")
            raw_image = frame.file.read(MAX_IMAGE_BYTES + 1)
            total_bytes += len(raw_image)
            if total_bytes > MAX_LOGIN_UPLOAD_BYTES:
                raise HTTPException(status_code=413, detail="The face-check capture is too large. Try again with the default camera settings.")
            image = decode_image(raw_image)
            _, _, face_box, angle, eye_ratio = face_pose_features(
                image,
                "forward",
                detector,
                settings["landmark_detection_confidence"],
            )
            images.append(image)
            face_data.append((face_box, angle, eye_ratio))

    blink_index, open_eye_limit = validate_blink([entry[2] for entry in face_data], settings)
    open_after_blink = [index for index in range(blink_index + 1, len(images)) if face_data[index][2] >= open_eye_limit]
    matching_index = open_after_blink[len(open_after_blink) // 2]
    face_box, angle, _ = face_data[matching_index]
    crop = aligned_face_crop(images[matching_index], face_box, angle)
    submitted_vectors = embeddings_for(crop, model_names)

    supabase = get_supabase_admin()
    try:
        profile_response = (
            supabase.table("users")
            .select("auth_user_id")
            .eq("email", normalized_email)
            .not_.is_("auth_user_id", "null")
            .maybe_single()
            .execute()
        )
        profile = profile_response.data
        auth_user_id = profile.get("auth_user_id") if profile else None
        if not auth_user_id:
            raise HTTPException(status_code=401, detail="Face verification failed. Check your email and face, or use password sign-in.")
        face_response = (
            supabase.table("face_profiles")
            .select("embeddings,model")
            .eq("user_id", auth_user_id)
            .maybe_single()
            .execute()
        )
        enrolled = face_response.data
    except HTTPException:
        raise
    except Exception as error:
        logger.exception("Face profile lookup failed")
        raise HTTPException(status_code=502, detail="Face verification is temporarily unavailable. Try again later.") from error

    if not enrolled:
        raise HTTPException(status_code=401, detail="Face verification failed. Check your email and face, or use password sign-in.")
    if enrolled.get("model") != profile_model:
        raise HTTPException(status_code=409, detail="This face profile uses an older model. Sign in with your password and enroll your face again.")

    stored_vectors = enrolled.get("embeddings")
    if not isinstance(stored_vectors, dict):
        raise HTTPException(status_code=409, detail="This face profile needs to be enrolled again using your password.")

    distances: dict[str, float] = {}
    thresholds = {
        "Facenet512": settings["facenet512_threshold"],
        "ArcFace": settings["arcface_threshold"],
    }
    for model_name in model_names:
        stored = stored_vectors.get(model_name)
        if not isinstance(stored, list) or len(stored) != len(submitted_vectors[model_name]):
            raise HTTPException(status_code=409, detail="This face profile needs to be enrolled again using your password.")
        stored_vector = np.asarray(stored, dtype=np.float32)
        if not np.isfinite(stored_vector).all():
            raise HTTPException(status_code=409, detail="This face profile needs to be enrolled again using your password.")
        distances[model_name] = float(np.linalg.norm(stored_vector - submitted_vectors[model_name]))

    passed = all(distances[name] <= thresholds[name] for name in model_names)
    logger.info(
        "Face verification completed: passed=%s distances=%s",
        passed,
        {name: round(distance, 4) for name, distance in distances.items()},
    )
    if not passed:
        raise HTTPException(status_code=401, detail="Face verification failed. Check your email and face, or use password sign-in.")

    return {"verified": True, "auth_user_id": auth_user_id}




def _face_iou(box_a: dict[str, int], box_b: dict[str, int]) -> float:
    ax1, ay1 = box_a["x"], box_a["y"]
    ax2, ay2 = ax1 + box_a["w"], ay1 + box_a["h"]
    bx1, by1 = box_b["x"], box_b["y"]
    bx2, by2 = bx1 + box_b["w"], by1 + box_b["h"]
    intersection_w = max(0, min(ax2, bx2) - max(ax1, bx1))
    intersection_h = max(0, min(ay2, by2) - max(ay1, by1))
    intersection = intersection_w * intersection_h
    area_a = max(0, box_a["w"]) * max(0, box_a["h"])
    area_b = max(0, box_b["w"]) * max(0, box_b["h"])
    union = area_a + area_b - intersection
    return intersection / union if union else 0.0


def _face_overlap(box_a: dict[str, int], box_b: dict[str, int]) -> float:
    """Intersection divided by the smaller face box; useful for crop duplicates."""
    ax1, ay1 = box_a["x"], box_a["y"]
    ax2, ay2 = ax1 + box_a["w"], ay1 + box_a["h"]
    bx1, by1 = box_b["x"], box_b["y"]
    bx2, by2 = bx1 + box_b["w"], by1 + box_b["h"]
    iw = max(0, min(ax2, bx2) - max(ax1, bx1))
    ih = max(0, min(ay2, by2) - max(ay1, by1))
    intersection = iw * ih
    smaller = min(box_a["w"] * box_a["h"], box_b["w"] * box_b["h"])
    return intersection / smaller if smaller > 0 else 0.0


def _image_tiles(image: np.ndarray) -> list[tuple[np.ndarray, int, int]]:
    """Create overlapping crops so small and edge-positioned group faces get another pass."""
    height, width = image.shape[:2]
    tiles: list[tuple[np.ndarray, int, int]] = [(image, 0, 0)]
    if width < 700 or height < 500:
        return tiles

    # Roughly 68% tiles with 50% overlap. Three positions per axis make sure
    # the center and edges are covered without leaving narrow uncovered strips.
    tile_w = min(width, max(480, int(width * 0.68)))
    tile_h = min(height, max(400, int(height * 0.68)))
    def positions(full: int, tile: int) -> list[int]:
        if tile >= full:
            return [0]
        return sorted({0, (full - tile) // 2, full - tile})

    for y in positions(height, tile_h):
        for x in positions(width, tile_w):
            crop = image[y:y + tile_h, x:x + tile_w]
            if crop.size and (x != 0 or y != 0 or crop.shape[:2] != image.shape[:2]):
                tiles.append((crop, x, y))
    return tiles


def _is_duplicate_face(box_a: dict[str, int], box_b: dict[str, int]) -> bool:
    if _face_iou(box_a, box_b) >= 0.28 or _face_overlap(box_a, box_b) >= 0.68:
        return True
    # Some detectors return boxes of noticeably different sizes for the same
    # face. Treat them as duplicates only when centers are also very close.
    center_a = (box_a["x"] + box_a["w"] / 2, box_a["y"] + box_a["h"] / 2)
    center_b = (box_b["x"] + box_b["w"] / 2, box_b["y"] + box_b["h"] / 2)
    scale = max(1.0, min(box_a["w"], box_a["h"], box_b["w"], box_b["h"]))
    distance = math.hypot(center_a[0] - center_b[0], center_a[1] - center_b[1])
    return distance < 0.22 * scale and _face_overlap(box_a, box_b) >= 0.35


def _passes_human_face_mesh_check(
    image: np.ndarray,
    region: dict[str, int],
    min_detection_confidence: float = 0.70,
) -> bool:
    """Require a coherent MediaPipe face mesh before accepting a detection.

    This is a stricter human-face landmark gate, not a perfect human-vs-cartoon
    classifier. Stylized illustrations may still pass, and some real faces
    (tiny, side-profile, occluded, or poorly lit) may be rejected.
    """
    image_height, image_width = image.shape[:2]
    x = max(0, int(region.get("x", 0)))
    y = max(0, int(region.get("y", 0)))
    w = max(0, int(region.get("w", 0)))
    h = max(0, int(region.get("h", 0)))
    if w < 24 or h < 24:
        return False

    # Include a small margin around the detector's face box.
    pad_x = int(w * 0.12)
    pad_y = int(h * 0.12)
    x0 = max(0, x - pad_x)
    y0 = max(0, y - pad_y)
    x1 = min(image_width, x + w + pad_x)
    y1 = min(image_height, y + h + pad_y)
    crop = image[y0:y1, x0:x1]
    if crop.size == 0:
        return False

    # Upscale small faces to give the landmark detector a fair chance.
    crop_h, crop_w = crop.shape[:2]
    scale = min(3.0, 256.0 / max(1, min(crop_h, crop_w)))
    if scale > 1.05:
        crop = cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)

    try:
        with mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=2,
            refine_landmarks=True,
            min_detection_confidence=min_detection_confidence,
        ) as mesh:
            result = mesh.process(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB))

        faces = result.multi_face_landmarks or []
        if len(faces) != 1:
            return False

        points = faces[0].landmark
        if len(points) < 468:
            return False

        # Sanity-check key facial geometry and landmark positions.
        left_eye = points[33]
        right_eye = points[263]
        nose = points[1]
        chin = points[152]
        eye_width = abs(right_eye.x - left_eye.x)
        face_height = abs(chin.y - (left_eye.y + right_eye.y) / 2)
        if not (0.12 <= eye_width <= 0.85 and 0.18 <= face_height <= 0.90):
            return False
        if not all(math.isfinite(v) for v in (nose.x, nose.y, eye_width, face_height)):
            return False
        eye_center_x = (left_eye.x + right_eye.x) / 2
        if abs(nose.x - eye_center_x) > eye_width * 0.65:
            return False
        return True
    except Exception as error:
        logger.debug("Human face landmark gate failed: %s", error)
        return False


def _detect_faces_with_multi_pass(
    image: np.ndarray,
    settings: dict[str, Any],
    *,
    include_diagnostics: bool = False,
) -> list[dict[str, Any]] | tuple[list[dict[str, Any]], dict[str, Any]]:
    """Run multiple detectors on the full image and overlapping/upscaled crops."""
    candidates: list[dict[str, Any]] = []
    tiles = _image_tiles(image)
    passes: list[tuple[np.ndarray, int, int, str, float]] = []

    for tile_index, (tile, offset_x, offset_y) in enumerate(tiles):
        if settings["recognition_detector_backend"] != "ensemble":
            backends = (settings["recognition_detector_backend"],)
        elif tile_index == 0:
            backends = ("retinaface", "mediapipe", "opencv")
        else:
            # RetinaFace is strongest for small group-photo faces; run MediaPipe
            # on crops too as a second independent detector.
            backends = ("retinaface", "mediapipe")

        min_side = min(tile.shape[:2])
        scale = 1.0 if min_side >= 720 else min(2.0, 900.0 / max(1, min_side))
        detector_image = (
            cv2.resize(tile, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
            if scale > 1.001 else tile
        )
        for backend in backends:
            passes.append((detector_image, offset_x, offset_y, backend, scale))

    for detector_image, offset_x, offset_y, backend, scale in passes:
        try:
            detected = DeepFace.analyze(
                img_path=detector_image,
                actions=["age"],
                detector_backend=backend,
                enforce_detection=True,
                align=True,
                silent=True,
            )
            if isinstance(detected, dict):
                detected = [detected]
            for item in detected or []:
                region = item.get("region") or {}
                local_x = int(round(float(region.get("x", 0)) / scale))
                local_y = int(round(float(region.get("y", 0)) / scale))
                box = {
                    "x": max(0, min(image.shape[1] - 1, local_x + offset_x)),
                    "y": max(0, min(image.shape[0] - 1, local_y + offset_y)),
                    "w": max(0, int(round(float(region.get("w", 0)) / scale))),
                    "h": max(0, int(round(float(region.get("h", 0)) / scale))),
                }
                box["w"] = min(box["w"], image.shape[1] - box["x"])
                box["h"] = min(box["h"], image.shape[0] - box["y"])
                if box["w"] < 12 or box["h"] < 12:
                    continue

                raw_confidence = item.get("face_confidence")
                try:
                    confidence = float(raw_confidence)
                    if not math.isfinite(confidence):
                        confidence = 0.0
                except (TypeError, ValueError):
                    confidence = 0.0
                if confidence < settings["recognition_min_face_confidence"]:
                    continue

                item_copy = dict(item)
                item_copy["region"] = box
                candidates.append({"data": item_copy, "box": box, "confidence": confidence, "backend": backend})
        except Exception as error:
            logger.warning(
                "Face detection pass failed (backend=%s, offset=%s,%s, scale=%.2f): %s",
                backend, offset_x, offset_y, scale, str(error)
            )

    # Prefer high-confidence detections, but retain a face found by only one
    # backend when it does not overlap an already accepted face.
    backend_priority = {"retinaface": 3, "mediapipe": 2, "opencv": 1}
    candidates.sort(key=lambda row: (row["confidence"], backend_priority.get(row["backend"], 0)), reverse=True)
    unique: list[dict[str, Any]] = []
    for candidate in candidates:
        if any(_is_duplicate_face(candidate["box"], existing["box"]) for existing in unique):
            continue
        unique.append(candidate)

    # Require a coherent MediaPipe face mesh for every candidate. This reduces
    # cartoon/object false positives before age, emotion, and skin analysis.
    mesh_verified: list[dict[str, Any]] = []
    rejected_by_mesh = 0
    for row in unique:
        if _passes_human_face_mesh_check(
            image,
            row["box"],
            min_detection_confidence=max(0.65, float(settings["landmark_detection_confidence"])),
        ):
            mesh_verified.append(row)
        else:
            rejected_by_mesh += 1

    # Stable visual order: top-to-bottom, then left-to-right.
    mesh_verified.sort(key=lambda row: (
        row["box"]["y"] + row["box"]["h"] / 2,
        row["box"]["x"] + row["box"]["w"] / 2,
    ))
    logger.info(
        "Group face detection: image=%sx%s tiles=%s candidates=%s unique_faces=%s mesh_verified=%s rejected_by_mesh=%s",
        image.shape[1], image.shape[0], len(tiles), len(candidates), len(unique),
        len(mesh_verified), rejected_by_mesh,
    )
    accepted = [row["data"] for row in mesh_verified]
    if include_diagnostics:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        brightness = float(np.mean(gray))
        short_side = min(image.shape[:2])
        quality_flags = []
        if short_side < 320:
            quality_flags.append("low_resolution")
        if sharpness < 35.0:
            quality_flags.append("blurry")
        if brightness < 35.0:
            quality_flags.append("too_dark")
        elif brightness > 220.0:
            quality_flags.append("too_bright")
        return accepted, {
            "candidate_count": len(unique),
            "rejected_by_mesh": rejected_by_mesh,
            "sharpness": round(sharpness, 2),
            "brightness": round(brightness, 2),
            "short_side": int(short_side),
            "quality_flags": quality_flags,
        }
    return accepted


def _face_capture_quality(
    image: np.ndarray,
    region: dict[str, Any],
    good_min: int = 75,
    fair_min: int = 45,
) -> dict[str, Any]:
    image_height, image_width = image.shape[:2]
    x = max(0, int(region.get("x", 0)))
    y = max(0, int(region.get("y", 0)))
    width = max(0, int(region.get("w", 0)))
    height = max(0, int(region.get("h", 0)))
    right = min(image_width, x + width)
    bottom = min(image_height, y + height)
    crop = image[y:bottom, x:right]

    if crop.size == 0 or image_width <= 0 or image_height <= 0:
        return {
            "score": 0,
            "label": "poor",
            "sharpness": 0.0,
            "brightness": 0.0,
            "face_area_percent": 0.0,
        }

    gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    brightness = float(np.mean(gray))
    face_area_percent = float((crop.shape[0] * crop.shape[1]) / (image_height * image_width) * 100)

    sharpness_score = min(100.0, max(0.0, sharpness / 1.2))
    if brightness < 75:
        lighting_score = max(0.0, brightness / 75 * 100)
    elif brightness > 180:
        lighting_score = max(0.0, 100 - (brightness - 180) / 75 * 100)
    else:
        lighting_score = 100.0
    size_score = min(100.0, max(0.0, face_area_percent / 8 * 100))
    score = round(sharpness_score * 0.45 + lighting_score * 0.35 + size_score * 0.20)
    label = "good" if score >= good_min else "fair" if score >= fair_min else "poor"

    return {
        "score": score,
        "label": label,
        "sharpness": round(sharpness, 2),
        "brightness": round(brightness, 1),
        "face_area_percent": round(face_area_percent, 2),
    }


JEWELLERY_RECOMMENDATIONS: dict[str, dict[str, Any]] = {
    "Deep": {
        "metals": ["Gold", "Rose gold", "Bronze"],
        "styles": ["Bold hoop earrings", "Layered necklaces", "Statement cuffs"],
        "gemstones": ["Emerald", "Ruby", "Amethyst", "Turquoise"],
        "note": "Rich metal finishes and saturated gemstone colors are worth trying.",
    },
    "Tan": {
        "metals": ["Yellow gold", "Rose gold", "Bronze"],
        "styles": ["Medium-to-large hoops", "Layered chains", "Pendant necklaces"],
        "gemstones": ["Turquoise", "Citrine", "Garnet", "Peridot"],
        "note": "Warm metal finishes and earthy or vivid gemstones are worth trying.",
    },
    "Medium": {
        "metals": ["Gold", "Rose gold", "Silver"],
        "styles": ["Delicate hoops", "Layered necklaces", "Pearl studs"],
        "gemstones": ["Pearl", "Teal", "Amethyst", "Coral"],
        "note": "A mix of warm and cool metals can work; choose based on personal preference.",
    },
    "Light": {
        "metals": ["Silver", "Rose gold", "White gold"],
        "styles": ["Delicate chain necklaces", "Small hoops", "Minimalist studs"],
        "gemstones": ["Aquamarine", "Rose quartz", "Amethyst", "Pearl"],
        "note": "Light, delicate pieces and soft gemstone colors are worth trying.",
    },
    "Fair": {
        "metals": ["Silver", "White gold", "Rose gold"],
        "styles": ["Pearl earrings", "Fine necklaces", "Minimalist bracelets"],
        "gemstones": ["Sapphire", "Emerald", "Pearl", "Rose quartz"],
        "note": "Cool-toned or soft-colored stones can create a gentle contrast.",
    },
}


SKIN_TONE_PALETTES: dict[str, list[dict[str, str]]] = {
    "Deep": [
        {"name": "Royal Blue", "hex": "#4169E1"},
        {"name": "Emerald", "hex": "#008F6B"},
        {"name": "Fuchsia", "hex": "#D62976"},
        {"name": "Burnt Orange", "hex": "#CC5500"},
    ],
    "Tan": [
        {"name": "Cobalt Blue", "hex": "#0047AB"},
        {"name": "Plum", "hex": "#673147"},
        {"name": "Mustard", "hex": "#D4A017"},
        {"name": "Forest Green", "hex": "#228B22"},
    ],
    "Medium": [
        {"name": "Terracotta", "hex": "#C66B4E"},
        {"name": "Olive", "hex": "#808000"},
        {"name": "Teal", "hex": "#008080"},
        {"name": "Cream", "hex": "#FFF1D0"},
    ],
    "Light": [
        {"name": "Coral", "hex": "#FF7F50"},
        {"name": "Lavender", "hex": "#B57EDC"},
        {"name": "Forest Green", "hex": "#228B22"},
        {"name": "Teal", "hex": "#008080"},
    ],
    "Fair": [
        {"name": "Burgundy", "hex": "#800020"},
        {"name": "Navy", "hex": "#000080"},
        {"name": "Dusty Rose", "hex": "#DCAE96"},
        {"name": "Emerald", "hex": "#008F6B"},
    ],
}


def _skin_tone_analysis(
    image: np.ndarray,
    region: dict[str, Any],
    face_quality: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Estimate an approximate visible shade from a central facial crop.

    This is a simple lighting-sensitive pixel heuristic, not a validated
    skin-tone or undertone classifier.
    """
    image_height, image_width = image.shape[:2]
    x = max(0, int(region.get("x", 0)))
    y = max(0, int(region.get("y", 0)))
    width = max(0, int(region.get("w", 0)))
    height = max(0, int(region.get("h", 0)))
    right = min(image_width, x + width)
    bottom = min(image_height, y + height)
    face_crop = image[y:bottom, x:right]

    unavailable = {
        "label": "Unavailable",
        "sample_hex": None,
        "lightness": None,
        "confidence": "low",
        "suitable_colors": [],
        "jewellery": None,
        "note": "Could not get a reliable color sample from this face.",
    }
    if face_crop.size == 0 or face_crop.shape[0] < 12 or face_crop.shape[1] < 12:
        return unavailable

    crop_height, crop_width = face_crop.shape[:2]
    # Avoid hairline, eyes, lips and the outer face boundary as much as possible.
    central = face_crop[
        int(crop_height * 0.28):int(crop_height * 0.76),
        int(crop_width * 0.20):int(crop_width * 0.80),
    ]
    if central.size == 0:
        return unavailable

    hsv = cv2.cvtColor(central, cv2.COLOR_BGR2HSV)
    lab = cv2.cvtColor(central, cv2.COLOR_BGR2LAB)
    saturation = hsv[:, :, 1]
    value = hsv[:, :, 2]
    lightness = lab[:, :, 0].astype(np.float32) * (100.0 / 255.0)
    # Exclude very dark shadow pixels and clipped highlights; retain natural skin hues.
    mask = (value >= 45) & (value <= 245) & (saturation >= 15) & (lightness >= 12) & (lightness <= 92)
    valid_pixels = central[mask]
    valid_lightness = lightness[mask]
    if valid_pixels.shape[0] < 30:
        return unavailable

    median_bgr = np.median(valid_pixels, axis=0).astype(np.uint8)
    b, g, r = [int(channel) for channel in median_bgr]
    sample_hex = f"#{r:02X}{g:02X}{b:02X}"
    median_l = float(np.median(valid_lightness))

    if median_l < 32:
        label = "Deep"
    elif median_l < 45:
        label = "Tan"
    elif median_l < 60:
        label = "Medium"
    elif median_l < 72:
        label = "Light"
    else:
        label = "Fair"

    quality_label = (face_quality or {}).get("label", "poor")
    confidence = "low" if quality_label == "poor" else "approximate"
    return {
        "label": label,
        "sample_hex": sample_hex,
        "lightness": round(median_l, 1),
        "confidence": confidence,
        "suitable_colors": SKIN_TONE_PALETTES[label],
        "jewellery": JEWELLERY_RECOMMENDATIONS[label],
        "note": "Approximate shade estimate; lighting, camera settings and makeup can change the result. Jewellery suggestions are style ideas based on shade only, not undertone analysis.",
    }


# Gender-presentation classifier settings.
# These thresholds control when the system abstains; they are not calibrated
# probabilities. RetinaFace alignment is attempted per crop, with a direct-crop
# fallback for small or difficult faces. Validate with labelled local test data.
# More permissive abstention settings: these reduce "Uncertain" outputs.
# They do NOT make the underlying DeepFace model more accurate or calibrate
# its scores. Validate predictions on labelled images before deployment.
GENDER_MIN_CONFIDENCE = 51.5
GENDER_MIN_SCORE_GAP = 3.0
GENDER_MIN_FACE_SIDE = 48
GENDER_MODEL_INPUT_MIN_SIDE = 224
GENDER_MODEL_INPUT_MAX_SIDE = 1024
GENDER_CROP_MARGINS = (0.00, 0.10, 0.22)
GENDER_CROP_WEIGHTS = (1.35, 1.00, 0.75)
GENDER_MIN_CROP_AGREEMENT = 0.50


def _gender_scores_for_crop(face_crop: np.ndarray) -> tuple[float, float] | None:
    """Return DeepFace's male/female scores for one sufficiently clear face crop."""
    if face_crop is None or not isinstance(face_crop, np.ndarray) or face_crop.size == 0:
        return None
    if face_crop.ndim != 3 or face_crop.shape[2] != 3:
        return None

    height, width = face_crop.shape[:2]
    if min(height, width) < GENDER_MIN_FACE_SIDE:
        return None

    # DeepFace receives OpenCV BGR arrays. Upscaling helps the model process
    # small detected faces, but cannot recreate detail missing from the photo.
    scale = GENDER_MODEL_INPUT_MIN_SIDE / float(min(height, width))
    if scale > 1.0:
        face_crop = cv2.resize(
            face_crop,
            (max(1, int(round(width * scale))), max(1, int(round(height * scale)))),
            interpolation=cv2.INTER_CUBIC,
        )
    height, width = face_crop.shape[:2]
    largest = max(height, width)
    if largest > GENDER_MODEL_INPUT_MAX_SIDE:
        scale = GENDER_MODEL_INPUT_MAX_SIDE / float(largest)
        face_crop = cv2.resize(
            face_crop,
            (max(1, int(round(width * scale))), max(1, int(round(height * scale)))),
            interpolation=cv2.INTER_AREA,
        )

    def extract_scores(
        result: Any, *, require_single_face: bool = True
    ) -> tuple[float, float] | None:
        # Never take result[0] from a multi-face crop: that may be a nearby
        # person's score rather than the face currently being analyzed.
        if isinstance(result, list):
            if not result or (require_single_face and len(result) != 1):
                return None
            result = result[0]
        scores = result.get("gender") if isinstance(result, dict) else None
        if not isinstance(scores, dict):
            return None
        normalized: dict[str, float] = {}
        for label, score in scores.items():
            try:
                value = float(score)
                if math.isfinite(value) and 0.0 <= value <= 100.0:
                    normalized[str(label).strip().lower()] = value
            except (TypeError, ValueError):
                continue
        male_score = normalized.get("man", normalized.get("male"))
        female_score = normalized.get("woman", normalized.get("female"))
        if male_score is None or female_score is None:
            return None
        total = male_score + female_score
        if total <= 0:
            return None
        return (male_score * 100.0 / total, female_score * 100.0 / total)

    # First ask RetinaFace to locate and align the face inside this crop. This
    # can reduce errors caused by tilted heads or loose detector bounding boxes.
    # If that detector cannot find a face (common with small group-photo faces),
    # fall back to the already-cropped image so one failed alignment does not
    # discard the sample.
    try:
        aligned_result = DeepFace.analyze(
            img_path=face_crop,
            actions=["gender"],
            detector_backend="retinaface",
            enforce_detection=True,
            align=True,
            silent=True,
        )
        aligned_scores = extract_scores(aligned_result, require_single_face=True)
        if aligned_scores is not None:
            return aligned_scores
    except Exception:
        logger.debug("RetinaFace gender-crop alignment failed; using direct crop", exc_info=True)

    direct_result = DeepFace.analyze(
        img_path=face_crop,
        actions=["gender"],
        detector_backend="skip",
        enforce_detection=False,
        align=False,
        silent=True,
    )
    return extract_scores(direct_result, require_single_face=True)


def _estimate_gender_presentation(
    image: np.ndarray, region: dict[str, Any]
) -> tuple[str, float | None]:
    """Estimate visible facial presentation from weighted views of one face."""
    try:
        if image is None or not isinstance(image, np.ndarray) or image.size == 0:
            return "Uncertain", None

        x = max(0, int(region.get("x", 0)))
        y = max(0, int(region.get("y", 0)))
        w = max(0, int(region.get("w", 0)))
        h = max(0, int(region.get("h", 0)))
        if w < GENDER_MIN_FACE_SIDE or h < GENDER_MIN_FACE_SIDE:
            return "Uncertain", None

        image_h, image_w = image.shape[:2]
        crop_scores: list[tuple[float, float]] = []
        crop_weights: list[float] = []

        # Evaluate the detector's face box and two modest context margins.
        # Very wide margins can include hair/background and reduce reliability.
        for margin, weight in zip(GENDER_CROP_MARGINS, GENDER_CROP_WEIGHTS):
            pad_x = int(round(w * margin))
            pad_y = int(round(h * margin))
            x0 = max(0, x - pad_x)
            y0 = max(0, y - pad_y)
            x1 = min(image_w, x + w + pad_x)
            y1 = min(image_h, y + h + pad_y)
            face_crop = image[y0:y1, x0:x1]
            if face_crop.size == 0 or min(face_crop.shape[:2]) < GENDER_MIN_FACE_SIDE:
                continue
            try:
                scores = _gender_scores_for_crop(face_crop)
                if scores is not None:
                    crop_scores.append(scores)
                    crop_weights.append(weight)
            except Exception:
                logger.debug("A gender crop variant failed", exc_info=True)

        if not crop_scores:
            return "Uncertain", None

        weights = np.asarray(crop_weights, dtype=np.float64)
        weights /= weights.sum()
        male_values = np.asarray([score[0] for score in crop_scores], dtype=np.float64)
        female_values = np.asarray([score[1] for score in crop_scores], dtype=np.float64)
        male_score = float(np.average(male_values, weights=weights))
        female_score = float(np.average(female_values, weights=weights))
        confidence = max(male_score, female_score)
        score_gap = abs(male_score - female_score)

        # Require agreement across crop variants; otherwise abstain instead of
        # presenting a weak estimate as a certain answer.
        winners = [male > female for male, female in crop_scores]
        agreement = max(sum(winners), len(winners) - sum(winners)) / len(winners)
        if (
            confidence < GENDER_MIN_CONFIDENCE
            or score_gap < GENDER_MIN_SCORE_GAP
            or agreement < GENDER_MIN_CROP_AGREEMENT
        ):
            return "Uncertain", round(confidence, 1)

        return ("Male" if male_score > female_score else "Female"), round(confidence, 1)
    except Exception:
        logger.exception("Per-face gender presentation estimation failed")
        return "Uncertain", None


# Emotion analysis is performed on each detected face separately. These values
# are estimates of visible expression, not a measurement of someone's feelings.
EMOTION_CROP_MARGINS = (0.08, 0.16)
EMOTION_MIN_TOP_SCORE = 30.0
EMOTION_MIN_AGREEMENT = 0.50

def _emotion_scores_for_crop(face_crop: np.ndarray) -> dict[str, float] | None:
    if face_crop.size == 0 or min(face_crop.shape[:2]) < 32:
        return None
    # Upscale small face crops to help the expression model read facial details.
    h, w = face_crop.shape[:2]
    if min(h, w) < 160:
        scale = min(3.0, 160.0 / min(h, w))
        face_crop = cv2.resize(face_crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    result = DeepFace.analyze(
        img_path=face_crop,
        actions=["emotion"],
        detector_backend="skip",
        enforce_detection=False,
        align=False,
        silent=True,
    )
    if isinstance(result, list):
        result = result[0] if result else {}
    raw = result.get("emotion") if isinstance(result, dict) else None
    if not isinstance(raw, dict):
        return None
    scores: dict[str, float] = {}
    for key, value in raw.items():
        try:
            number = float(value)
            if math.isfinite(number) and number >= 0:
                scores[str(key).lower()] = number
        except (TypeError, ValueError):
            continue
    total = sum(scores.values())
    if not scores or total <= 0:
        return None
    # DeepFace normally returns percentages. Normalize defensively.
    return {key: value * 100.0 / total for key, value in scores.items()}

def _estimate_face_emotion(
    image: np.ndarray, region: dict[str, Any]
) -> tuple[str, dict[str, float], float | None]:
    x, y = max(0, int(region.get("x", 0))), max(0, int(region.get("y", 0)))
    w, h = max(0, int(region.get("w", 0))), max(0, int(region.get("h", 0)))
    if w < 32 or h < 32:
        return "uncertain", {}, None
    variants: list[dict[str, float]] = []
    for margin in EMOTION_CROP_MARGINS:
        px, py = int(w * margin), int(h * margin)
        crop = image[max(0, y-py):min(image.shape[0], y+h+py),
                     max(0, x-px):min(image.shape[1], x+w+px)]
        try:
            scores = _emotion_scores_for_crop(crop)
            if scores:
                variants.append(scores)
        except Exception:
            logger.debug("An emotion crop variant failed", exc_info=True)
    if not variants:
        return "uncertain", {}, None
    labels = sorted({label for row in variants for label in row})
    averaged = {label: float(np.mean([row.get(label, 0.0) for row in variants])) for label in labels}
    total = sum(averaged.values())
    if total > 0:
        averaged = {label: value * 100.0 / total for label, value in averaged.items()}
    ranked = sorted(averaged.items(), key=lambda item: item[1], reverse=True)
    top_label, top_score = ranked[0]
    winners = [max(row.items(), key=lambda item: item[1])[0] for row in variants if row]
    agreement = sum(label == top_label for label in winners) / max(1, len(winners))
    if top_score < EMOTION_MIN_TOP_SCORE or agreement < EMOTION_MIN_AGREEMENT:
        return "uncertain", {k: round(v, 2) for k, v in averaged.items()}, round(top_score, 1)
    return top_label, {k: round(v, 2) for k, v in averaged.items()}, round(top_score, 1)


@app.post("/emotion/analyze")
async def analyze_emotion(
    file: UploadFile = File(...),
    liveness_frames: list[UploadFile] | None = File(default=None),
):
    """
    Analyze multiple faces in one image.

    Age and emotion are AI estimates. Liveness is only a basic blink challenge,
    not proof that a person is genuine or physically present.
    """
    try:
        settings = get_face_settings()
        if file.content_type not in {"image/jpeg", "image/png", "image/webp"}:
            raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WebP image.")

        contents = await file.read(10 * 1024 * 1024 + 1)
        if not contents:
            raise HTTPException(status_code=400, detail="Uploaded image is empty.")
        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="Image size is too large. Maximum is 10 MB.")

        image = cv2.imdecode(np.frombuffer(contents, dtype=np.uint8), cv2.IMREAD_COLOR)
        if image is None:
            raise HTTPException(status_code=400, detail="Invalid image file.")

        height, width = image.shape[:2]
        if width < 64 or height < 64:
            raise HTTPException(status_code=422, detail="Image resolution is too small for face analysis.")

        liveness_check: dict[str, str] = {
            "status": "not_checked",
            "message": "Use the camera analysis to run the basic blink check.",
        }
        if liveness_frames:
            if len(liveness_frames) != LOGIN_FRAME_COUNT:
                raise HTTPException(status_code=400, detail=f"Liveness check needs {LOGIN_FRAME_COUNT} camera frames.")

            frame_bytes = 0
            eye_ratios: list[float] = []
            try:
                with mp.solutions.face_mesh.FaceMesh(
                    static_image_mode=True,
                    max_num_faces=2,
                    refine_landmarks=True,
                    min_detection_confidence=settings["landmark_detection_confidence"],
                ) as detector:
                    for frame in liveness_frames:
                        if frame.content_type not in {"image/jpeg", "image/png", "image/webp"}:
                            raise HTTPException(status_code=415, detail="Liveness frames must be JPEG, PNG, or WebP images.")
                        raw_frame = await frame.read(MAX_IMAGE_BYTES + 1)
                        frame_bytes += len(raw_frame)
                        if frame_bytes > MAX_LOGIN_UPLOAD_BYTES:
                            raise HTTPException(status_code=413, detail="The liveness capture is too large. Please try again.")
                        frame_image = decode_image(raw_frame)
                        _, _, _, _, eye_ratio = face_pose_features(frame_image, "forward", detector)
                        eye_ratios.append(eye_ratio)

                validate_blink(eye_ratios, settings)
                liveness_check = {
                    "status": "passed",
                    "message": "A blink was detected in the live camera sequence. This is a basic check, not proof of identity.",
                }
            except HTTPException as error:
                detail = str(error.detail)
                is_blink_failure = "blink" in detail.lower()
                liveness_check = {
                    "status": "failed" if is_blink_failure else "not_checked",
                    "message": detail,
                }
            except Exception:
                logger.exception("Recognition liveness check failed")
                liveness_check = {
                    "status": "not_checked",
                    "message": "The blink check could not be completed. Try again in brighter light with one face in view.",
                }

            # Camera captures must pass the blink challenge before any face
            # attributes are analyzed. Uploaded photos omit liveness_frames and
            # continue through the normal still-image validation path.
            if liveness_check["status"] != "passed":
                raise HTTPException(
                    status_code=422,
                    detail={
                        "code": "LIVENESS_FAILED",
                        "message": liveness_check["message"] or "Liveness check failed. Please try again.",
                    },
                )

        results, detection_info = _detect_faces_with_multi_pass(
            image, settings, include_diagnostics=True
        )
        if not results:
            quality_flags = detection_info["quality_flags"]
            if quality_flags:
                error_code = "IMAGE_QUALITY_TOO_LOW"
                message = (
                    "The image quality is too low to check for a human face. "
                    "Please upload a sharper, brighter, higher-resolution photo "
                    "with the face clearly visible and facing the camera."
                )
            else:
                error_code = "NO_VALID_HUMAN_FACE"
                message = (
                    "No valid human face was detected. Please upload a clear photo "
                    "of a real human face. Animals, cartoons, drawings, and objects "
                    "cannot be analyzed."
                )
            raise HTTPException(
                status_code=422,
                detail={
                    "code": error_code,
                    "message": message,
                    "diagnostics": detection_info,
                },
            )

        faces: list[dict[str, Any]] = []
        for index, face in enumerate(results):
            region = face.get("region") or {}
            dominant_emotion, emotions, emotion_confidence = _estimate_face_emotion(
                image, region
            )

            confidence = face.get("face_confidence")
            try:
                confidence_value = float(confidence)
                if not math.isfinite(confidence_value):
                    confidence_value = None
            except (TypeError, ValueError):
                confidence_value = None

            age_value = face.get("age")
            try:
                age_result = int(round(float(age_value))) if age_value is not None else None
            except (TypeError, ValueError):
                age_result = None

            # Run gender estimation on this face's own crop rather than reusing
            # the full-image detector result. This helps keep group-photo faces
            # from being associated with another person's score.
            # This is only a visual-presentation estimate, not gender identity.
            gender_estimate, gender_confidence = _estimate_gender_presentation(
                image, region
            )

            face_quality = _face_capture_quality(
                image,
                region,
                settings["quality_good_min"],
                settings["quality_fair_min"],
            )
            skin_tone = _skin_tone_analysis(image, region, face_quality)

            faces.append({
                "face_index": index,
                "age": age_result,
                "gender_estimate": gender_estimate,
                "gender_confidence": gender_confidence,
                "dominant_emotion": dominant_emotion,
                "emotion_confidence": emotion_confidence,
                "emotions": emotions,
                "bounding_box": {
                    "x": int(region.get("x", 0)),
                    "y": int(region.get("y", 0)),
                    "width": int(region.get("w", 0)),
                    "height": int(region.get("h", 0)),
                },
                "face_confidence": (
                    round(confidence_value, 4) if confidence_value is not None else None
                ),
                "face_quality": face_quality,
                "skin_tone": skin_tone,
            })

        return {
            "success": True,
            "face_count": len(faces),
            "faces": faces,
            "liveness_check": liveness_check,
        }

    except HTTPException:
        raise
    except Exception as error:
        logger.exception("Multiple-face emotion analysis failed")
        raise HTTPException(
            status_code=500,
            detail="Face analysis failed. Check the backend logs.",
        ) from error


@app.post("/benchmark/recognition")
def benchmark_recognition_models(
    images: list[UploadFile] = File(...),
    expected_face_counts: str = Form(...),
    detector_backends: str = Form(...),
    benchmark_key: str | None = Header(default=None, alias="X-Benchmark-Key"),
) -> dict[str, Any]:
    """Compare recognition detectors against admin-supplied face-count labels."""
    require_benchmark_key(benchmark_key)
    expected_counts = parse_benchmark_list(expected_face_counts, "expected face count")
    backends = parse_benchmark_list(detector_backends, "detector")
    supported_backends = {"ensemble", "retinaface", "mediapipe", "opencv"}
    if not 1 <= len(images) <= MAX_RECOGNITION_BENCHMARK_IMAGES:
        raise HTTPException(status_code=400, detail=f"Choose between 1 and {MAX_RECOGNITION_BENCHMARK_IMAGES} recognition images.")
    if len(expected_counts) != len(images) or any(type(count) is not int or count < 0 or count > 50 for count in expected_counts):
        raise HTTPException(status_code=400, detail="Provide one whole-number expected face count (0–50) for every image.")
    if len(backends) < 2 or len(backends) > len(supported_backends) or any(not isinstance(backend, str) or backend not in supported_backends for backend in backends):
        raise HTTPException(status_code=400, detail="Select at least two supported detector models to compare.")
    if len(set(backends)) != len(backends):
        raise HTTPException(status_code=400, detail="Select each detector model only once.")

    total_bytes = 0
    decoded_images: list[np.ndarray] = []
    for index, upload in enumerate(images, start=1):
        try:
            image, total_bytes = decode_benchmark_upload(upload, total_bytes)
        except HTTPException as error:
            raise HTTPException(status_code=error.status_code, detail=f"Image {index}: {error.detail}") from error
        decoded_images.append(image)

    base_settings = get_face_settings(force_refresh=True)
    results: list[dict[str, Any]] = []
    benchmark_started = time.perf_counter()
    for backend in backends:
        model_settings = {**base_settings, "recognition_detector_backend": backend}
        warmup_started = time.perf_counter()
        _detect_faces_with_multi_pass(decoded_images[0], model_settings)
        warmup_ms = (time.perf_counter() - warmup_started) * 1000

        per_image: list[dict[str, int]] = []
        elapsed_ms = 0.0
        for image, expected in zip(decoded_images, expected_counts, strict=True):
            started = time.perf_counter()
            detected_count = len(_detect_faces_with_multi_pass(image, model_settings))
            elapsed_ms += (time.perf_counter() - started) * 1000
            per_image.append({"expected_faces": expected, "detected_faces": detected_count})

        exact_matches = sum(item["expected_faces"] == item["detected_faces"] for item in per_image)
        mean_absolute_error = sum(abs(item["expected_faces"] - item["detected_faces"]) for item in per_image) / len(per_image)
        results.append({
            "model": backend,
            "sample_count": len(per_image),
            "face_count_accuracy_pct": round(exact_matches / len(per_image) * 100, 2),
            "mean_absolute_face_count_error": round(mean_absolute_error, 3),
            "average_ms_per_image": round(elapsed_ms / len(per_image), 2),
            "warmup_ms": round(warmup_ms, 2),
            "image_results": per_image,
        })

    return {
        "success": True,
        "benchmark_type": "recognition",
        "sample_count": len(decoded_images),
        "configuration": {
            "recognition_min_face_confidence": base_settings["recognition_min_face_confidence"],
        },
        "benchmark_total_ms": round((time.perf_counter() - benchmark_started) * 1000, 2),
        "accuracy_definition": "Exact agreement with the admin-provided number of visible faces per image; this is count accuracy, not bounding-box precision/recall.",
        "results": results,
    }


@app.post("/benchmark/identity")
def benchmark_identity_models(
    pair_images: list[UploadFile] = File(...),
    pair_labels: str = Form(...),
    embedding_models: str = Form(...),
    benchmark_key: str | None = Header(default=None, alias="X-Benchmark-Key"),
) -> dict[str, Any]:
    """Compare identity embeddings on labeled same-person/different-person pairs."""
    require_benchmark_key(benchmark_key)
    labels = parse_benchmark_list(pair_labels, "identity pair")
    models = parse_benchmark_list(embedding_models, "embedding model")
    if not 2 <= len(labels) <= MAX_IDENTITY_BENCHMARK_PAIRS:
        raise HTTPException(status_code=400, detail=f"Create between 2 and {MAX_IDENTITY_BENCHMARK_PAIRS} labeled identity pairs.")
    if len(pair_images) != len(labels) * 2 or any(type(label) is not bool for label in labels):
        raise HTTPException(status_code=400, detail="Each pair needs two images and a same-person/different-person label.")
    if not any(labels) or all(labels):
        raise HTTPException(status_code=400, detail="Include at least one same-person pair and one different-person pair.")
    if not models or len(models) > 4 or any(not isinstance(model, str) or model not in DEEPFACE_BENCHMARK_MODELS for model in models) or len(set(models)) != len(models):
        raise HTTPException(status_code=400, detail="Choose up to four supported DeepFace embedding models.")

    total_bytes = 0
    crops: list[np.ndarray] = []
    preprocessing_started = time.perf_counter()
    settings = get_face_settings(force_refresh=True)
    for index, upload in enumerate(pair_images, start=1):
        try:
            image, total_bytes = decode_benchmark_upload(upload, total_bytes)
            _, _, face_box, angle, _ = face_pose_features(
                image,
                "benchmark",
                min_detection_confidence=settings["landmark_detection_confidence"],
            )
            crops.append(aligned_face_crop(image, face_box, angle))
        except HTTPException as error:
            raise HTTPException(status_code=error.status_code, detail=f"Pair image {index}: {error.detail}") from error
    preprocessing_ms = (time.perf_counter() - preprocessing_started) * 1000

    model_results: list[dict[str, Any]] = []
    benchmark_started = time.perf_counter()
    workspace_thresholds = {
        "Facenet512": settings["facenet512_threshold"],
        "ArcFace": settings["arcface_threshold"],
    }
    for model_name in models:
        warmup_started = time.perf_counter()
        try:
            embeddings_for(crops[0], [model_name])
        except HTTPException as error:
            model_results.append({"model": model_name, "error": str(error.detail)})
            continue
        warmup_ms = (time.perf_counter() - warmup_started) * 1000

        vectors: list[np.ndarray] = []
        inference_ms = 0.0
        try:
            for crop in crops:
                started = time.perf_counter()
                vector = embeddings_for(crop, [model_name])[model_name]
                inference_ms += (time.perf_counter() - started) * 1000
                vectors.append(vector)
        except HTTPException as error:
            model_results.append({"model": model_name, "error": str(error.detail)})
            continue

        production_supported = model_name in FACE_MODELS
        threshold = float(
            workspace_thresholds[model_name]
            if production_supported
            else deepface_find_threshold(model_name, "euclidean_l2")
        )
        true_positive = true_negative = false_positive = false_negative = 0
        pair_results: list[dict[str, Any]] = []
        same_distances: list[float] = []
        different_distances: list[float] = []
        for index, is_same_person in enumerate(labels):
            distance = float(np.linalg.norm(vectors[index * 2] - vectors[index * 2 + 1]))
            predicted_same = distance <= threshold
            if is_same_person:
                same_distances.append(distance)
                if predicted_same:
                    true_positive += 1
                else:
                    false_negative += 1
            else:
                different_distances.append(distance)
                if predicted_same:
                    false_positive += 1
                else:
                    true_negative += 1
            pair_results.append({
                "pair_number": index + 1,
                "expected_same_person": is_same_person,
                "predicted_same_person": predicted_same,
                "distance": round(distance, 5),
            })

        total_pairs = len(labels)
        precision_denominator = true_positive + false_positive
        model_results.append({
            "model": model_name,
            "threshold": round(threshold, 5),
            "threshold_source": "Current workspace setting" if production_supported else "DeepFace tuned default",
            "production_supported": production_supported,
            "active_for_login": model_name in settings["embedding_models"],
            "distance_metric": "L2 distance between normalized embeddings",
            "pair_count": total_pairs,
            "accuracy_pct": round((true_positive + true_negative) / total_pairs * 100, 2),
            "precision_pct": round(true_positive / precision_denominator * 100, 2) if precision_denominator else None,
            "recall_pct": round(true_positive / (true_positive + false_negative) * 100, 2) if true_positive + false_negative else None,
            "false_accept_rate_pct": round(false_positive / (false_positive + true_negative) * 100, 2) if false_positive + true_negative else None,
            "false_reject_rate_pct": round(false_negative / (false_negative + true_positive) * 100, 2) if false_negative + true_positive else None,
            "average_ms_per_image": round(inference_ms / len(crops), 2),
            "warmup_ms": round(warmup_ms, 2),
            "average_same_pair_distance": round(sum(same_distances) / len(same_distances), 5) if same_distances else None,
            "average_different_pair_distance": round(sum(different_distances) / len(different_distances), 5) if different_distances else None,
            "pair_results": pair_results,
        })

    if not any("accuracy_pct" in result for result in model_results):
        raise HTTPException(status_code=503, detail="None of the selected face models could run. Check that their model weights are available to the Python service.")

    return {
        "success": True,
        "benchmark_type": "identity",
        "pair_count": len(labels),
        "image_count": len(crops),
        "configuration": {
            "active_login_models": settings["embedding_models"],
            "facenet512_threshold": settings["facenet512_threshold"],
            "arcface_threshold": settings["arcface_threshold"],
            "landmark_detection_confidence": settings["landmark_detection_confidence"],
        },
        "preprocessing_ms": round(preprocessing_ms, 2),
        "benchmark_total_ms": round((time.perf_counter() - benchmark_started) * 1000 + preprocessing_ms, 2),
        "accuracy_definition": "Same/different identity predictions evaluated against the admin-provided pair labels using the current workspace distance thresholds.",
        "results": model_results,
    }
