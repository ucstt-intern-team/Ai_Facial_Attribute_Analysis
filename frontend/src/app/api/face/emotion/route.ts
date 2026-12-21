import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_LIVENESS_CAPTURE_SIZE = 24 * 1024 * 1024;
const LIVENESS_FRAME_COUNT = 24;
const PYTHON_API_TIMEOUT_MS = 180_000;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type PythonErrorDetail = string | { message?: unknown; code?: unknown };

function getErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "Face analysis failed.";
  const record = payload as Record<string, unknown>;
  const detail = record.detail as PythonErrorDetail | undefined;
  if (typeof record.error === "string") return record.error;
  if (typeof detail === "string") return detail;
  if (detail && typeof detail === "object" && typeof detail.message === "string") {
    return detail.message;
  }
  return "Face analysis failed.";
}

export async function POST(request: NextRequest) {
  try {
    const incoming = await request.formData();
    const file = incoming.get("file");
    const livenessFrames = incoming.getAll("liveness_frames");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required." }, { status: 400 });
    }
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Please upload a JPEG, PNG, or WebP image." },
        { status: 415 },
      );
    }
    if (file.size === 0) {
      return NextResponse.json({ error: "Uploaded image is empty." }, { status: 400 });
    }
    if (file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { error: "Image size must be less than 10 MB." },
        { status: 413 },
      );
    }

    // Still-image uploads do not need liveness frames. Camera submissions must
    // contain the complete frame sequence so the Python service can validate it.
    if (livenessFrames.length !== 0 && livenessFrames.length !== LIVENESS_FRAME_COUNT) {
      return NextResponse.json(
        { error: `The blink check needs ${LIVENESS_FRAME_COUNT} camera frames. Start a new capture and try again.` },
        { status: 400 },
      );
    }

    const body = new FormData();
    body.append("file", file, file.name);
    let livenessBytes = 0;

    for (const [index, frame] of livenessFrames.entries()) {
      if (!(frame instanceof File)) {
        return NextResponse.json({ error: "Invalid liveness frame." }, { status: 400 });
      }
      if (!ALLOWED_IMAGE_TYPES.has(frame.type)) {
        return NextResponse.json(
          { error: "Liveness frames must be JPEG, PNG, or WebP images." },
          { status: 415 },
        );
      }
      if (frame.size === 0) {
        return NextResponse.json({ error: "A liveness frame is empty. Please retry the camera check." }, { status: 400 });
      }
      livenessBytes += frame.size;
      if (livenessBytes > MAX_LIVENESS_CAPTURE_SIZE) {
        return NextResponse.json(
          { error: "The blink-check capture is too large. Please try again." },
          { status: 413 },
        );
      }
      body.append("liveness_frames", frame, `liveness-${index + 1}.jpg`);
    }

    const apiUrl = (process.env.FACE_SERVICE_URL || "http://127.0.0.1:8001").replace(/\/+$/, "");
    const response = await fetch(`${apiUrl}/emotion/analyze`, {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(PYTHON_API_TIMEOUT_MS),
    });

    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return NextResponse.json(
        { error: getErrorMessage(payload), detail: payload && typeof payload === "object" ? (payload as Record<string, unknown>).detail : undefined },
        { status: response.status },
      );
    }

    if (
      !payload ||
      typeof payload !== "object" ||
      (payload as Record<string, unknown>).success !== true ||
      !Array.isArray((payload as Record<string, unknown>).faces)
    ) {
      return NextResponse.json(
        { error: "Invalid response from Python Face Analysis Service." },
        { status: 502 },
      );
    }

    const data = payload as { faces: unknown[] };
    return NextResponse.json(
      { ...payload, face_count: data.faces.length },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Face Analysis API Error:", error);

    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        { error: "Face analysis timed out. Please try a clearer or smaller image." },
        { status: 504 },
      );
    }

    return NextResponse.json(
      { error: "Unable to connect to Python Face Analysis Service. Check that FastAPI is running on port 8001." },
      { status: 500 },
    );
  }
}
