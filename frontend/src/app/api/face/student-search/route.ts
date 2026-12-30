import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    if (claimsError || typeof userId !== "string") return json({ error: "Sign in with a student affairs account before searching the student directory." }, 401);

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (sessionError || !session?.refresh_token) return json({ error: "Your sign-in session is missing. Sign in again and retry." }, 401);
    const { data: refreshedData, error: refreshError } = await supabase.auth.refreshSession(session);
    const accessToken = refreshedData.session?.access_token;
    if (refreshError || !accessToken) return json({ error: "Your sign-in session has expired. Sign in again and retry." }, 401);

    const serviceUrl = process.env.FACE_SERVICE_URL;
    if (!serviceUrl) return json({ error: "The Python face service is not configured." }, 503);
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return json({ error: "Choose a clear photo containing one student face." }, 400);
    if (!ACCEPTED_TYPES.has(file.type)) return json({ error: "Choose a JPEG, PNG, or WebP image." }, 415);
    if (file.size === 0 || file.size > MAX_IMAGE_BYTES) return json({ error: "The image must be between 1 byte and 6 MB." }, 413);

    const upstreamForm = new FormData();
    upstreamForm.set("file", file, file.name || "student-face-search");
    const upstream = await fetch(`${serviceUrl.replace(/\/$/, "")}/face/search-students`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: upstreamForm,
      cache: "no-store",
      signal: AbortSignal.timeout(180_000),
    });
    const result = await upstream.json().catch(() => ({ detail: "The face service returned an invalid response." }));
    return json(result, upstream.status);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Student face search is temporarily unavailable.";
    return json({ error: message }, 502);
  }
}
