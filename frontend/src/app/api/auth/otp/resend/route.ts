import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminAuthClient, createPublicAuthClient } from "@/lib/auth-otp-server";
import { createPendingOtpCookie, OTP_PENDING_COOKIE, verifyPendingOtpCookie } from "@/lib/auth-email-otp";
import { getAuthEmailDeliveryErrorMessage } from "@/lib/auth-email-delivery-error";

export const runtime = "nodejs";

type ResendMode = "login" | "session" | "signup";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({})) as { mode?: unknown };
    if (body.mode !== "login" && body.mode !== "session" && body.mode !== "signup") {
      return NextResponse.json({ error: "This verification request has expired. Start again." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const cookieStore = await cookies();
    const userId = verifyPendingOtpCookie(cookieStore.get(OTP_PENDING_COOKIE)?.value);
    if (!userId) {
      return NextResponse.json({ error: "This verification request has expired. Start again." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const admin = createAdminAuthClient();
    const { data, error } = await admin.auth.admin.getUserById(userId);
    const email = data.user?.email;
    if (error || !data.user || !email) {
      return NextResponse.json({ error: "The account for this verification request could not be found." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    if (body.mode === "signup" && data.user.email_confirmed_at) {
      return NextResponse.json({ error: "This account is already confirmed. Return to sign in." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    if (body.mode !== "signup" && !data.user.email_confirmed_at) {
      return NextResponse.json({ error: "Confirm this account before requesting a sign-in code." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const auth = createPublicAuthClient();
    const { error: resendError } = body.mode === "signup"
      ? await auth.auth.resend({ type: "signup", email })
      : await auth.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (resendError) throw resendError;

    const pending = createPendingOtpCookie(userId);
    const response = NextResponse.json({ email, expiresInSeconds: pending.maxAge }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set(OTP_PENDING_COOKIE, pending.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production" || new URL(request.url).protocol === "https:",
      path: "/",
      maxAge: pending.maxAge,
    });
    return response;
  } catch (cause) {
    console.error("Could not resend Supabase email verification:", cause);
    const message = getAuthEmailDeliveryErrorMessage(cause, "Could not send another code.");
    const status = /configured|AUTH_OTP_SECRET/i.test(message) ? 503 : 502;
    return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
