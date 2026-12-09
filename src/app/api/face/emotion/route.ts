import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const PYTHON_API_TIMEOUT_MS = 180_000;

type ProfileInput = {
  face_index: number;
  gender: string | null;
  race_ethnicity: string | null;
};

function isProfileArray(value: unknown): value is ProfileInput[] {
  return (
    Array.isArray(value) &&
    value.every((item) => {
      if (!item || typeof item !== "object") return false;
      const profile = item as Record<string, unknown>;
      return (
        Number.isInteger(profile.face_index) &&
        typeof profile.face_index === "number" &&
        profile.face_index >= 0 &&
        (profile.gender === null || typeof profile.gender === "string") &&
        (profile.race_ethnicity === null ||
          typeof profile.race_ethnicity === "string")
      );
    })
  );
}

export async function POST(request: NextRequest) {
  try {
    const incoming = await request.formData();
    const file = incoming.get("file");
    const profiles = incoming.get("profiles");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required." }, { status: 400 });
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return NextResponse.json(
        { error: "Please upload a JPEG, PNG, or WebP image." },
        { status: 415 }
      );
    }
    if (file.size === 0) {
      return NextResponse.json({ error: "Uploaded image is empty." }, { status: 400 });
    }
    if (file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { error: "Image size must be less than 10 MB." },
        { status: 413 }
      );
    }

    let profileJson: string | null = null;
    if (profiles !== null) {
      if (typeof profiles !== "string") {
        return NextResponse.json({ error: "Invalid profiles data." }, { status: 400 });
      }
      if (profiles.trim()) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(profiles);
        } catch {
          return NextResponse.json(
            { error: "Invalid profiles JSON format." },
            { status: 400 }
          );
        }
        if (!isProfileArray(parsed)) {
          return NextResponse.json(
            { error: "Profiles must be an array of valid face profile objects." },
            { status: 400 }
          );
        }
        profileJson = JSON.stringify(parsed);
      }
    }

    const body = new FormData();
    body.append("file", file, file.name);
    if (profileJson) body.append("profiles", profileJson);

    const apiUrl = (
      process.env.FACE_API_URL || "http://127.0.0.1:8001"
    ).replace(/\/+$/, "");

    const response = await fetch(`${apiUrl}/emotion/analyze`, {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(PYTHON_API_TIMEOUT_MS),
    });

    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const detail =
        payload && typeof payload === "object"
          ? (payload as Record<string, unknown>).detail ||
            (payload as Record<string, unknown>).error
          : null;
      return NextResponse.json(
        { error: typeof detail === "string" ? detail : "Face analysis failed." },
        { status: response.status }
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
        { status: 502 }
      );
    }

    const data = payload as { faces: unknown[] };
    return NextResponse.json(
      { ...payload, face_count: data.faces.length },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Face Analysis API Error:", error);

    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        { error: "Face analysis timed out. Please try a clearer or smaller image." },
        { status: 504 }
      );
    }

    return NextResponse.json(
      {
        error:
          "Unable to connect to Python Face Analysis Service. Check that FastAPI is running on port 8001.",
      },
      { status: 500 }
    );
  }
}
