import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError || !claimsData?.claims) {
      return NextResponse.json({ error: "Sign in before enrolling a face profile." }, { status: 401 });
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      return NextResponse.json({ error: "Your session expired. Sign in again." }, { status: 401 });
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
    return NextResponse.json(body, { status: upstream.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reach the Python face service.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
