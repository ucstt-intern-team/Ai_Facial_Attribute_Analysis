import type { ReactNode } from "react";
import type { AppRole } from "@/types";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import Dashboard from "./_components/dashboard";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  let initialRole: AppRole | null = null;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: claimsResult, error: authError } = await supabase.auth.getClaims();
    const authUserId = typeof claimsResult?.claims.sub === "string"
      ? claimsResult.claims.sub
      : null;

    if (!authError && authUserId) {
      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("auth_user_id", authUserId)
        .maybeSingle();

      if (profile?.role === "admin" || profile?.role === "user") {
        initialRole = profile.role;
      }
    }
  } catch {
    // The client dashboard still restores the session and resolves the role.
  }

  return <Dashboard initialRole={initialRole}>{children}</Dashboard>;
}
