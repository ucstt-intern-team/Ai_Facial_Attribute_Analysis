from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
import secrets
import threading
import time
from typing import Any

import cv2
import mediapipe as mp
import numpy as np
from deepface import DeepFace
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client, create_client


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(REPOSITORY_ROOT / ".env.local")

MODEL_NAME = "Facenet512"
EXPECTED_POSES = ["forward", "left", "right", "up", "down"]
MAX_IMAGE_BYTES = 6 * 1024 * 1024
bearer_scheme = HTTPBearer(auto_error=False)
app = FastAPI(title="DeepFaces Face Service", version="1.0.0")
supabase_admin: Client | None = None
challenge_lock = threading.Lock()
face_challenges: dict[str, dict[str, Any]] = {}
attempt_lock = threading.Lock()
attempts_by_ip: dict[str, list[float]] = {}
FACE_MATCH_THRESHOLD = 1.04  # DeepFace Facenet512 euclidean_l2 default threshold.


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
        recent = [stamp for stamp in attempts_by_ip.get(key, []) if stamp > window_start]
        if len(recent) >= limit:
            attempts_by_ip[key] = recent
            raise HTTPException(status_code=429, detail="Too many attempts. Wait a few minutes and try again.")
        recent.append(now)
        attempts_by_ip[key] = recent


def new_face_challenge(client_ip: str) -> dict[str, Any]:
    enforce_rate_limit(f"challenge:{client_ip}", 20)
    now = time.monotonic()
    directions = secrets.SystemRandom().sample(["left", "right", "up", "down"], 2)
    poses = ["forward", *directions]
    challenge_id = secrets.token_urlsafe(32)
    with challenge_lock:
        expired = [key for key, value in face_challenges.items() if value["expires_at"] <= now]
        for key in expired:
            face_challenges.pop(key, None)
        face_challenges[challenge_id] = {"poses": poses, "expires_at": now + 120}
    return {"challenge_id": challenge_id, "poses": poses, "expires_in_seconds": 120}


def consume_face_challenge(challenge_id: str, submitted_poses: Any) -> list[str]:
    with challenge_lock:
        challenge = face_challenges.pop(challenge_id, None)
    if not challenge or challenge["expires_at"] <= time.monotonic():
        raise HTTPException(status_code=400, detail="Face check expired. Start a new camera check.")
    if submitted_poses != challenge["poses"]:
        raise HTTPException(status_code=400, detail="Face check instructions changed. Start a new camera check.")
    return challenge["poses"]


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


def face_pose_features(image: np.ndarray, pose_name: str) -> tuple[float, float]:
    mesh_api = mp.solutions.face_mesh
    with mesh_api.FaceMesh(
        static_image_mode=True,
        max_num_faces=2,
        refine_landmarks=False,
        min_detection_confidence=0.55,
    ) as detector:
        result = detector.process(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))

    faces = result.multi_face_landmarks or []
    if len(faces) != 1:
        raise HTTPException(
            status_code=422,
            detail=f"The {pose_name} frame must contain exactly one clearly visible face.",
        )

    points = faces[0].landmark
    left_eye = points[33]
    right_eye = points[263]
    nose = points[1]
    chin = points[152]
    eye_center_x = (left_eye.x + right_eye.x) / 2
    eye_center_y = (left_eye.y + right_eye.y) / 2
    eye_width = abs(right_eye.x - left_eye.x)
    face_height = abs(chin.y - eye_center_y)

    if eye_width < 0.04 or face_height < 0.08:
        raise HTTPException(status_code=422, detail=f"Move closer to the camera for the {pose_name} frame.")

    # Frames arrive mirrored to match the selfie preview, so left/right use
    # the participant's own perspective.
    yaw_offset = (nose.x - eye_center_x) / eye_width
    pitch_ratio = (nose.y - eye_center_y) / face_height
    return float(yaw_offset), float(pitch_ratio)


def validate_pose(
    pose_name: str,
    yaw_offset: float,
    pitch_ratio: float,
    forward_yaw: float,
    forward_pitch: float,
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


def embedding_for(image: np.ndarray) -> list[float]:
    try:
        rows: list[dict[str, Any]] = DeepFace.represent(
            img_path=cv2.flip(image, 1),
            model_name=MODEL_NAME,
            detector_backend="opencv",
            enforce_detection=True,
            align=True,
        )
    except Exception as error:
        raise HTTPException(status_code=422, detail="DeepFace could not find a clear face in one of the frames.") from error

    if len(rows) != 1 or not rows[0].get("embedding"):
        raise HTTPException(status_code=422, detail="Each frame must contain exactly one face.")
    return [float(value) for value in rows[0]["embedding"]]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "model": MODEL_NAME}


@app.post("/face/challenge")
def create_face_login_challenge(request: Request) -> dict[str, Any]:
    client_ip = request.client.host if request.client else "unknown"
    return new_face_challenge(client_ip)


@app.post("/face/verify")
def verify_face_login(
    request: Request,
    email: str = Form(...),
    challenge_id: str = Form(...),
    poses: str = Form(...),
    frames: list[UploadFile] = File(...),
) -> dict[str, Any]:
    client_ip = request.client.host if request.client else "unknown"
    normalized_email = email.strip().lower()
    enforce_rate_limit(f"verify:ip:{client_ip}", 60)
    enforce_rate_limit(f"verify:email:{normalized_email}", 12)

    try:
        submitted_poses = json.loads(poses)
    except (json.JSONDecodeError, TypeError) as error:
        raise HTTPException(status_code=400, detail="The requested pose list is invalid.") from error
    expected_poses = consume_face_challenge(challenge_id, submitted_poses)
    if len(frames) != len(expected_poses):
        raise HTTPException(status_code=400, detail="Capture every requested pose before submitting.")

    decoded_frames: list[np.ndarray] = []
    pose_features: list[tuple[float, float]] = []
    for pose_name, frame in zip(expected_poses, frames, strict=True):
        if frame.content_type not in {"image/jpeg", "image/png", "image/webp"}:
            raise HTTPException(status_code=415, detail="Camera frames must be JPEG, PNG, or WebP images.")
        image = decode_image(frame.file.read(MAX_IMAGE_BYTES + 1))
        pose_features.append(face_pose_features(image, pose_name))
        decoded_frames.append(image)

    forward_yaw, forward_pitch = pose_features[0]
    for pose_name, (yaw, pitch) in zip(expected_poses, pose_features, strict=True):
        validate_pose(pose_name, yaw, pitch, forward_yaw, forward_pitch)

    probe = np.asarray(embedding_for(decoded_frames[0]), dtype=np.float32)
    probe_magnitude = float(np.linalg.norm(probe))
    if not probe_magnitude:
        raise HTTPException(status_code=401, detail="Face verification could not be completed.")
    probe = probe / probe_magnitude

    supabase = get_supabase_admin()
    try:
        user_rows = supabase.table("users").select("auth_user_id").eq("email", normalized_email).limit(1).execute().data or []
        user_id = user_rows[0].get("auth_user_id") if user_rows else None
        profile_rows = (
            supabase.table("face_profiles")
            .select("embeddings,model")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
            .data
            if user_id
            else []
        ) or []
    except Exception as error:
        raise HTTPException(status_code=503, detail="Face verification is temporarily unavailable.") from error

    if not user_id or not profile_rows or profile_rows[0].get("model") != MODEL_NAME:
        raise HTTPException(status_code=401, detail="Face verification could not be completed.")

    stored_embeddings = profile_rows[0].get("embeddings")
    forward_embeddings = [
        item.get("embedding")
        for item in stored_embeddings or []
        if isinstance(item, dict) and item.get("pose") == "forward"
    ]
    if not forward_embeddings and isinstance(stored_embeddings, list) and stored_embeddings and isinstance(stored_embeddings[0], (int, float)):
        forward_embeddings = [stored_embeddings]

    matches = False
    for values in forward_embeddings:
        stored = np.asarray(values, dtype=np.float32)
        magnitude = float(np.linalg.norm(stored))
        if stored.shape != probe.shape or not magnitude:
            continue
        distance = float(np.linalg.norm(probe - (stored / magnitude)))
        if distance <= FACE_MATCH_THRESHOLD:
            matches = True
            break

    if not matches:
        raise HTTPException(status_code=401, detail="Face verification could not be completed.")

    return {"verified": True, "auth_user_id": str(user_id)}


@app.post("/face/enroll")
def enroll_face(
    poses: str = Form(...),
    frames: list[UploadFile] = File(...),
    identity: tuple[str, Client] = Depends(authenticated_user),
) -> dict[str, Any]:
    user_id, supabase = identity

    try:
        submitted_poses = json.loads(poses)
    except (json.JSONDecodeError, TypeError) as error:
        raise HTTPException(status_code=400, detail="The requested pose list is invalid.") from error

    if submitted_poses != EXPECTED_POSES or len(frames) != len(EXPECTED_POSES):
        raise HTTPException(status_code=400, detail="Submit one frame for each required pose, in the requested order.")

    pose_embeddings: list[dict[str, Any]] = []
    pose_features: dict[str, tuple[float, float]] = {}
    decoded_frames: list[tuple[str, np.ndarray]] = []
    for pose_name, frame in zip(EXPECTED_POSES, frames, strict=True):
        if frame.content_type not in {"image/jpeg", "image/png", "image/webp"}:
            raise HTTPException(status_code=415, detail=f"The {pose_name} frame must be JPEG, PNG, or WebP.")
        image = decode_image(frame.file.read(MAX_IMAGE_BYTES + 1))
        pose_features[pose_name] = face_pose_features(image, pose_name)
        decoded_frames.append((pose_name, image))

    forward_yaw, forward_pitch = pose_features["forward"]
    for pose_name in EXPECTED_POSES:
        yaw, pitch = pose_features[pose_name]
        validate_pose(pose_name, yaw, pitch, forward_yaw, forward_pitch)

    for pose_name, image in decoded_frames:
        vector = np.asarray(embedding_for(image), dtype=np.float32)
        magnitude = float(np.linalg.norm(vector))
        if not magnitude:
            raise HTTPException(status_code=422, detail=f"The {pose_name} face features could not be normalized.")
        pose_embeddings.append({"pose": pose_name, "embedding": (vector / magnitude).astype(float).tolist()})

    try:
        supabase.table("face_profiles").upsert(
            {"user_id": user_id, "embeddings": pose_embeddings, "model": MODEL_NAME},
            on_conflict="user_id",
        ).execute()
        supabase.table("users").update({"face_enrolled_at": datetime.now(timezone.utc).isoformat()}).eq("auth_user_id", user_id).execute()
    except Exception as error:
        raise HTTPException(status_code=502, detail="The face profile could not be saved to Supabase.") from error

    return {"message": "Face profile enrolled.", "model": MODEL_NAME, "verified_poses": EXPECTED_POSES, "embedding_count": len(pose_embeddings)}
