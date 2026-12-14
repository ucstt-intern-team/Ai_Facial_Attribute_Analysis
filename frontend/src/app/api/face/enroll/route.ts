import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const currentSession = sessionData.session;
    if (sessionError || !currentSession?.refresh_token) {
      return NextResponse.json({ error: "Your sign-in session is missing. Sign in again before enrolling your face." }, { status: 401 });
    }

    const { data: refreshedData, error: refreshError } = await supabase.auth.refreshSession(currentSession);
    const accessToken = refreshedData.session?.access_token;
    if (refreshError || !accessToken) {
      return NextResponse.json({ error: "Your sign-in session has expired. Sign in again before enrolling your face." }, { status: 401 });
    }

    const serviceUrl = process.env.FACE_SERVICE_URL;
    if (!serviceUrl) {
      return NextResponse.json({ error: "The Python face service is not configured." }, { status: 503 });
    }

    const formData = await request.formData();
    const upstream = await fetch(`${serviceUrl.replace(/\/$/, "")}/face/enroll`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(300_000),
    });
    const body = await upstream.json().catch(() => ({ error: "The face service returned an invalid response." }));
    if (upstream.status === 401) {
      return NextResponse.json({ error: "Your Supabase session could not be verified. Sign out and sign in again, then retry enrollment." }, { status: 401 });
    }
    return NextResponse.json(body, { status: upstream.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reach the Python face service.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
