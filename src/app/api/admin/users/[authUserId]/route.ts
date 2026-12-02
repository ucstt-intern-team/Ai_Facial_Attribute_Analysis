import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function DELETE(_request: Request, context: { params: Promise<{ authUserId: string }> }) {
  try {
    const { authUserId } = await context.params;
    const supabase = await createServerSupabaseClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    const actorId = claimsData?.claims?.sub;
    if (claimsError || !actorId) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });

    const { data: actorProfile, error: actorError } = await supabase
      .from("users")
      .select("role")
      .eq("auth_user_id", actorId)
      .single();
    if (actorError || actorProfile.role !== "admin") return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
    if (actorId === authUserId) return NextResponse.json({ error: "You cannot delete the account you are currently using." }, { status: 409 });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return NextResponse.json({ error: "Add the server-only service key to .env.local." }, { status: 503 });

    const { data: targetProfile, error: targetError } = await supabase
      .from("users")
      .select("role")
      .eq("auth_user_id", authUserId)
      .single();
    if (targetError) return NextResponse.json({ error: "The account profile was not found." }, { status: 404 });

    if (targetProfile.role === "admin") {
      const { count, error: countError } = await supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin");
      if (countError) return NextResponse.json({ error: "Could not verify admin access before deletion." }, { status: 500 });
      if ((count ?? 0) <= 1) return NextResponse.json({ error: "The last admin account cannot be deleted." }, { status: 409 });
    }

    const adminClient = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(authUserId);
    if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete the account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
