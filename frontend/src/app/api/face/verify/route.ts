import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createPendingOtpCookie, OTP_PENDING_COOKIE } from "@/lib/auth-email-otp";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const serviceUrl = process.env.FACE_SERVICE_URL;
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceUrl) {
    return NextResponse.json({ error: "The Python face service is not configured." }, { status: 503 });
  }
  if (!projectUrl || !serviceRoleKey) {
    return NextResponse.json({ error: "Server-side Supabase credentials are not configured." }, { status: 503 });
  }

  try {
    const formData = await request.formData();
    const email = formData.get("email");
    const frames = formData.getAll("frames");
    const challengeId = formData.get("challenge_id");
    if (typeof email !== "string" || typeof challengeId !== "string" || frames.length !== 24 || frames.some((frame) => !(frame instanceof File))) {
      return NextResponse.json({ error: "The face check is incomplete. Start a new camera check." }, { status: 400 });
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const upstreamForm = new FormData();
    upstreamForm.set("email", email);
    upstreamForm.set("challenge_id", challengeId);
    frames.forEach((frame, index) => upstreamForm.append("frames", frame as File, `face-${index + 1}.jpg`));
    const upstream = await fetch(`${serviceUrl.replace(/\/$/, "")}/face/verify`, {
      method: "POST",
      headers: forwardedFor ? { "X-Forwarded-For": forwardedFor } : undefined,
      body: upstreamForm,
      cache: "no-store",
      signal: AbortSignal.timeout(180_000),
    });
    const result = await upstream.json().catch(() => ({ detail: "The face service returned an invalid response." })) as {
      detail?: string;
      error?: string;
      verified?: boolean;
      auth_user_id?: string;
    };
    if (!upstream.ok) {
      return NextResponse.json({ error: result.detail || result.error || "Face verification failed." }, {
        status: upstream.status,
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (result.verified !== true || !result.auth_user_id) {
      return NextResponse.json({ error: "Face verification failed." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    const admin = createClient(projectUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: userResult, error: userError } = await admin.auth.admin.getUserById(result.auth_user_id);
    const authUser = userResult.user;
    if (userError || !authUser?.email || authUser.email.trim().toLowerCase() !== email.trim().toLowerCase()) {
      return NextResponse.json({ error: "Face verification failed. Check your email and face, or use password sign-in." }, {
        status: 401,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const { data: linkResult, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: authUser.email,
    });
    const tokenHash = linkResult?.properties?.hashed_token;
    if (linkError || !tokenHash) {
      return NextResponse.json({ error: "The face matched, but Supabase could not create a sign-in session. Try password sign-in." }, {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const pending = createPendingOtpCookie(authUser.id);
    const response = NextResponse.json({ token_hash: tokenHash }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set(OTP_PENDING_COOKIE, pending.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production" || new URL(request.url).protocol === "https:",
      path: "/",
      maxAge: pending.maxAge,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Face verification is temporarily unavailable. Try again." }, {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
