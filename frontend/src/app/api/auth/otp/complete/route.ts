import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createOtpSessionCookie, OTP_PENDING_COOKIE, OTP_SESSION_COOKIE, verifyPendingOtpCookie } from "@/lib/auth-email-otp";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.getClaims();
    const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
    const sessionId = typeof data?.claims?.session_id === "string" ? data.claims.session_id : null;
    const cookieStore = await cookies();
    const pendingUserId = verifyPendingOtpCookie(cookieStore.get(OTP_PENDING_COOKIE)?.value);
    if (error || !userId || !sessionId || pendingUserId !== userId) {
      return NextResponse.json({ error: "Your verified session could not be confirmed. Please verify your email again." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    const mfaCookie = createOtpSessionCookie(userId, sessionId);
    const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    const secure = process.env.NODE_ENV === "production" || new URL(request.url).protocol === "https:";
    response.cookies.set(OTP_SESSION_COOKIE, mfaCookie.value, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: mfaCookie.maxAge,
    });
    response.cookies.set(OTP_PENDING_COOKIE, "", { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 0 });
    return response;
  } catch (cause) {
    console.error("Could not complete FaceBridge OTP session:", cause);
    return NextResponse.json({ error: "Could not finish email verification. Please sign in and try again." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
