import { NextResponse } from "next/server";
import { createPendingOtpCookie, OTP_PENDING_COOKIE } from "@/lib/auth-email-otp";
import { createAdminAuthClient, createPublicAuthClient } from "@/lib/auth-otp-server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getAuthEmailDeliveryErrorMessage } from "@/lib/auth-email-delivery-error";

export const runtime = "nodejs";

type Purpose = "login" | "session" | "signup";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({})) as {
      purpose?: unknown;
      email?: unknown;
      password?: unknown;
      user_id?: unknown;
    };
    if (body.purpose !== "login" && body.purpose !== "session" && body.purpose !== "signup") {
      return NextResponse.json({ error: "Choose a valid email verification step." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const purpose = body.purpose as Purpose;
    const admin = createAdminAuthClient();
    let userId = "";
    let email = "";

    if (purpose === "login") {
      if (typeof body.email !== "string" || typeof body.password !== "string" || !body.password) {
        return NextResponse.json({ error: "Enter your email and password, then try again." }, { status: 400, headers: { "Cache-Control": "no-store" } });
      }
      email = body.email.trim().toLowerCase();
      const auth = createPublicAuthClient();
      const { data, error } = await auth.auth.signInWithPassword({ email, password: body.password });
      if (error || !data.user?.email) {
        return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401, headers: { "Cache-Control": "no-store" } });
      }
      userId = data.user.id;
      const { error: otpError } = await auth.auth.signInWithOtp({
        email: data.user.email,
        options: { shouldCreateUser: false },
      });
      if (otpError) throw otpError;
      email = data.user.email;
    } else if (purpose === "signup") {
      if (typeof body.user_id !== "string" || typeof body.email !== "string") {
        return NextResponse.json({ error: "The new account could not be prepared for email verification." }, { status: 400, headers: { "Cache-Control": "no-store" } });
      }
      const { data, error } = await admin.auth.admin.getUserById(body.user_id);
      email = data.user?.email?.trim().toLowerCase() || "";
      if (error || !email || email !== body.email.trim().toLowerCase() || data.user?.email_confirmed_at) {
        return NextResponse.json({ error: "Could not prepare this new account. Confirm email is enabled in Supabase Auth, then try again." }, { status: 400, headers: { "Cache-Control": "no-store" } });
      }
      userId = data.user.id;
      // Supabase signUp already sent the signup code through the configured SMTP server.
    } else {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user?.email) {
        return NextResponse.json({ error: "Sign in before requesting a verification code." }, { status: 401, headers: { "Cache-Control": "no-store" } });
      }
      userId = data.user.id;
      email = data.user.email;
      const auth = createPublicAuthClient();
      const { error: otpError } = await auth.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });
      if (otpError) throw otpError;
    }

    const pending = createPendingOtpCookie(userId);
    const response = NextResponse.json({ email, purpose, expiresInSeconds: pending.maxAge }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set(OTP_PENDING_COOKIE, pending.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production" || new URL(request.url).protocol === "https:",
      path: "/",
      maxAge: pending.maxAge,
    });
    return response;
  } catch (cause) {
    console.error("Could not start Supabase email verification:", cause);
    const message = getAuthEmailDeliveryErrorMessage(cause, "Could not send a verification code.");
    const status = /configured|AUTH_OTP_SECRET/i.test(message) ? 503 : 502;
    return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
