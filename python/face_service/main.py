from __future__ import annotations

import json
import logging
import math
import os
import secrets
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import cv2
import mediapipe as mp
import numpy as np
from deepface import DeepFace
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel
from supabase import Client, create_client


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(REPOSITORY_ROOT / ".env.local")

FACE_MODELS = ("Facenet512", "ArcFace")
PROFILE_MODEL = "FaceMeshAlign+FaceMeshBlink+Facenet512+ArcFace-v3"
EXPECTED_POSES = ["forward", "left", "right", "up", "down"]
FORWARD_SAMPLE_COUNT = 3
LOGIN_FRAME_COUNT = 24
MAX_LOGIN_UPLOAD_BYTES = 24 * 1024 * 1024
MAX_IMAGE_BYTES = 6 * 1024 * 1024
CHALLENGE_TTL_SECONDS = 120


def read_threshold(env_name: str, default: float) -> float:
    try:
        value = float(os.getenv(env_name, str(default)))
    except ValueError as error:
        raise RuntimeError(f"{env_name} must be a positive number no greater than 2.") from error
    if not math.isfinite(value) or value <= 0 or value > 2:
        raise RuntimeError(f"{env_name} must be a positive number no greater than 2.")
    return value


FACE_MATCH_THRESHOLDS = {
    "Facenet512": read_threshold("FACE_MATCH_FACENET512_THRESHOLD", 1.04),
    "ArcFace": read_threshold("FACE_MATCH_ARCFACE_THRESHOLD", 1.13),
}

bearer_scheme = HTTPBearer(auto_error=False)
app = FastAPI(title="DeepFaces Face Service", version="2.0.0")
supabase_admin: Client | None = None
challenge_lock = threading.Lock()
face_challenges: dict[str, dict[str, Any]] = {}
attempt_lock = threading.Lock()
attempts_by_key: dict[str, list[float]] = {}
logger = logging.getLogger("deepfaces.face_auth")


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
    image: np.ndarray, pose_name: str, detector: Any | None = None
) -> tuple[float, float, tuple[int, int, int, int], float, float]:
    if detector is None:
        with mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=2,
            refine_landmarks=True,
            min_detection_confidence=0.45,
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
    pose_name: str, yaw_offset: float, pitch_ratio: float, forward_yaw: float, forward_pitch: float
) -> None:
    valid = {
        "forward": abs(yaw_offset - forward_yaw) <= 0.10 and abs(pitch_ratio - forward_pitch) <= 0.055,
        "left": yaw_offset <= forward_yaw - 0.13,
        "right": yaw_offset >= forward_yaw + 0.13,
        "up": pitch_ratio <= forward_pitch - 0.07,
        "down": pitch_ratio >= forward_pitch + 0.07,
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


def validate_blink(eye_ratios: list[float]) -> tuple[int, float]:
    open_baseline = float(np.percentile(eye_ratios, 75))
    if not math.isfinite(open_baseline) or open_baseline < 0.06:
        raise HTTPException(status_code=422, detail="Keep both eyes open and visible, then try face verification again.")
    open_limit = open_baseline * 0.88
    closed_limit = open_baseline * 0.82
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


def embeddings_for(face_crop: np.ndarray) -> dict[str, np.ndarray]:
    vectors: dict[str, np.ndarray] = {}
    for model_name in FACE_MODELS:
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
    return {"status": "ok", "models": list(FACE_MODELS), "profile_model": PROFILE_MODEL}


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
        pose_features[pose_name] = face_pose_features(image, pose_name)
        decoded_frames[pose_name] = image

    forward_yaw, forward_pitch, _, _, _ = pose_features["forward"]
    for pose_name in EXPECTED_POSES:
        yaw, pitch, _, _, _ = pose_features[pose_name]
        validate_pose(pose_name, yaw, pitch, forward_yaw, forward_pitch)

    model_samples: dict[str, list[np.ndarray]] = {model_name: [] for model_name in FACE_MODELS}
    for index, sample in enumerate(forward_samples, start=1):
        if sample.content_type not in {"image/jpeg", "image/png", "image/webp"}:
            raise HTTPException(status_code=415, detail=f"Forward sample {index} must be JPEG, PNG, or WebP.")
        image = decode_image(sample.file.read(MAX_IMAGE_BYTES + 1))
        yaw, pitch, face_box, angle, _ = face_pose_features(image, "forward")
        validate_pose("forward", yaw, pitch, forward_yaw, forward_pitch)
        crop = aligned_face_crop(image, face_box, angle)
        for model_name, vector in embeddings_for(crop).items():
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
            {"user_id": user_id, "embeddings": profile_vectors, "model": PROFILE_MODEL},
            on_conflict="user_id",
        ).execute()
        supabase.table("users").update({"face_enrolled_at": datetime.now(timezone.utc).isoformat()}).eq("auth_user_id", user_id).execute()
    except Exception as error:
        logger.exception("Could not save a face profile")
        raise HTTPException(status_code=502, detail="The face profile could not be saved to Supabase.") from error

    return {
        "message": "Face profile enrolled. Three forward samples were averaged for two face models.",
        "model": PROFILE_MODEL,
        "verified_poses": EXPECTED_POSES,
        "embedding_count": len(profile_vectors),
    }


@app.post("/face/verify")
def verify_face_login(
    request: Request,
    email: str = Form(...),
    challenge_id: str = Form(...),
    frames: list[UploadFile] = File(...),
) -> dict[str, Any]:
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
        min_detection_confidence=0.45,
    ) as detector:
        for frame in frames:
            if frame.content_type not in {"image/jpeg", "image/png", "image/webp"}:
                raise HTTPException(status_code=415, detail="Camera frames must be JPEG, PNG, or WebP.")
            raw_image = frame.file.read(MAX_IMAGE_BYTES + 1)
            total_bytes += len(raw_image)
            if total_bytes > MAX_LOGIN_UPLOAD_BYTES:
                raise HTTPException(status_code=413, detail="The face-check capture is too large. Try again with the default camera settings.")
            image = decode_image(raw_image)
            _, _, face_box, angle, eye_ratio = face_pose_features(image, "forward", detector)
            images.append(image)
            face_data.append((face_box, angle, eye_ratio))

    blink_index, open_eye_limit = validate_blink([entry[2] for entry in face_data])
    open_after_blink = [index for index in range(blink_index + 1, len(images)) if face_data[index][2] >= open_eye_limit]
    matching_index = open_after_blink[len(open_after_blink) // 2]
    face_box, angle, _ = face_data[matching_index]
    crop = aligned_face_crop(images[matching_index], face_box, angle)
    submitted_vectors = embeddings_for(crop)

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
    if enrolled.get("model") != PROFILE_MODEL:
        raise HTTPException(status_code=409, detail="This face profile uses an older model. Sign in with your password and enroll your face again.")

    stored_vectors = enrolled.get("embeddings")
    if not isinstance(stored_vectors, dict):
        raise HTTPException(status_code=409, detail="This face profile needs to be enrolled again using your password.")

    distances: dict[str, float] = {}
    for model_name in FACE_MODELS:
        stored = stored_vectors.get(model_name)
        if not isinstance(stored, list) or len(stored) != len(submitted_vectors[model_name]):
            raise HTTPException(status_code=409, detail="This face profile needs to be enrolled again using your password.")
        stored_vector = np.asarray(stored, dtype=np.float32)
        if not np.isfinite(stored_vector).all():
            raise HTTPException(status_code=409, detail="This face profile needs to be enrolled again using your password.")
        distances[model_name] = float(np.linalg.norm(stored_vector - submitted_vectors[model_name]))

    passed = all(distances[name] <= FACE_MATCH_THRESHOLDS[name] for name in FACE_MODELS)
    logger.info(
        "Face verification completed: passed=%s distances=%s",
        passed,
        {name: round(distance, 4) for name, distance in distances.items()},
    )
    if not passed:
        raise HTTPException(status_code=401, detail="Face verification failed. Check your email and face, or use password sign-in.")

    return {"verified": True, "auth_user_id": auth_user_id}


@app.post("/emotion/analyze")
async def analyze_emotion(file: UploadFile = File(...)):

    try:
        # Read uploaded image
        contents = await file.read()

        if not contents:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty."
            )

        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Image size is too large."
            )

        # Convert bytes to OpenCV image
        image_array = np.frombuffer(
            contents,
            dtype=np.uint8
        )

        image = cv2.imdecode(
            image_array,
            cv2.IMREAD_COLOR
        )

        if image is None:
            raise HTTPException(
                status_code=400,
                detail="Invalid image file."
            )

        # DeepFace emotion analysis
        results = DeepFace.analyze(
            img_path=image,
            actions=["age", "emotion"],
            enforce_detection=True,
            detector_backend="opencv",
            silent=True
        )

        if not results:
            raise HTTPException(
                status_code=400,
                detail="No face detected."
            )

        # Get the first detected face
        face = results[0]

        emotions = {
            key: round(float(value), 2)
            for key, value in face["emotion"].items()
        }

        return {
            "success": True,
            "age": int(round(float(face["age"]))),
            "dominant_emotion": face["dominant_emotion"],
            "emotions": emotions,
            "face_confidence": round(
                float(face["face_confidence"]), 2
            )
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

