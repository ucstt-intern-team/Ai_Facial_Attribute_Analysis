import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AppRole } from "@/types";
import { OTP_SESSION_COOKIE, verifyOtpSessionCookie } from "@/lib/auth-email-otp";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import Dashboard from "./_components/dashboard";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  let initialRole: AppRole | null = null;
  let needsEmailOtp = false;
  let authenticatedUserId: string | null = null;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: claimsResult, error: authError } = await supabase.auth.getClaims();
    const authUserId = typeof claimsResult?.claims.sub === "string"
      ? claimsResult.claims.sub
      : null;
    authenticatedUserId = authUserId;
    const authSessionId = typeof claimsResult?.claims.session_id === "string"
      ? claimsResult.claims.session_id
      : null;

    if (authUserId && authError) needsEmailOtp = true;

    if (!authError && authUserId) {
      const [{ data: profile }, cookieStore] = await Promise.all([
        supabase
          .from("users")
          .select("role")
          .eq("auth_user_id", authUserId)
          .maybeSingle(),
        cookies(),
      ]);

      if (profile?.role === "student_affairs" || profile?.role === "student") {
        initialRole = profile.role;
      }
      needsEmailOtp = !authSessionId
        || !verifyOtpSessionCookie(cookieStore.get(OTP_SESSION_COOKIE)?.value, authUserId, authSessionId);
    }
  } catch {
    // Authentication errors are handled by the client dashboard or auth proxy.
    needsEmailOtp = Boolean(authenticatedUserId);
  }

  if (needsEmailOtp) redirect("/verify-otp?mode=session");

  return <Dashboard initialRole={initialRole}>{children}</Dashboard>;
}
