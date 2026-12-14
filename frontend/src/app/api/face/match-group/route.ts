import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    if (claimsError || typeof userId !== "string") {
      return json({ error: "Sign in before comparing face images." }, 401);
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (sessionError || !session?.refresh_token) {
      return json({ error: "Your sign-in session is missing. Sign in again and retry." }, 401);
    }
    const { data: refreshedData, error: refreshError } = await supabase.auth.refreshSession(session);
    const accessToken = refreshedData.session?.access_token;
    if (refreshError || !accessToken) {
      return json({ error: "Your sign-in session has expired. Sign in again and retry." }, 401);
    }

    const serviceUrl = process.env.FACE_SERVICE_URL;
    if (!serviceUrl) return json({ error: "The Python face service is not configured." }, 503);

    const formData = await request.formData();
    const targetFile = formData.get("target_file");
    const groupFile = formData.get("group_file");
    if (!(targetFile instanceof File) || !(groupFile instanceof File)) {
      return json({ error: "Upload both a single-person photo and a group photo." }, 400);
    }
    for (const file of [targetFile, groupFile]) {
      if (!ACCEPTED_TYPES.has(file.type)) return json({ error: "Both images must be JPEG, PNG, or WebP." }, 415);
      if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
        return json({ error: "Each image must be between 1 byte and 6 MB." }, 413);
      }
    }

    const upstreamForm = new FormData();
    upstreamForm.set("target_file", targetFile, targetFile.name || "target-face");
    upstreamForm.set("group_file", groupFile, groupFile.name || "group-photo");
    const forwardedFor = request.headers.get("x-forwarded-for");
    const upstream = await fetch(`${serviceUrl.replace(/\/$/, "")}/face/match-group`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(forwardedFor ? { "X-Forwarded-For": forwardedFor } : {}),
      },
      body: upstreamForm,
      cache: "no-store",
      signal: AbortSignal.timeout(300_000),
    });
    const result = await upstream.json().catch(() => ({ detail: "The face service returned an invalid response." }));
    return json(result, upstream.status);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Face image comparison is temporarily unavailable.";
    return json({ error: message }, 502);
  }
}
