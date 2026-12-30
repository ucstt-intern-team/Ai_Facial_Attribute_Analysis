import { NextResponse } from "next/server";
import { createAdminAuthClient } from "@/lib/auth-otp-server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function DELETE(_request: Request, context: { params: Promise<{ noticeId: string }> }) {
  try {
    const { noticeId } = await context.params;
    const sessionClient = await createServerSupabaseClient();
    const { data: claimsData, error: claimsError } = await sessionClient.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    if (claimsError || typeof userId !== "string") return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });

    const adminClient = createAdminAuthClient();
    const { data: profile, error: profileError } = await adminClient
      .from("users")
      .select("role")
      .eq("auth_user_id", userId)
      .maybeSingle();
    if (profileError) throw profileError;
    if (profile?.role !== "student_affairs") return NextResponse.json({ error: "Student affairs access is required." }, { status: 403 });

    const { error } = await adminClient.from("notices").delete().eq("id", noticeId);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not remove university notice:", error);
    return NextResponse.json({ error: "The notice could not be removed." }, { status: 500 });
  }
}
