import { NextResponse } from "next/server";
import { createAdminAuthClient } from "@/lib/auth-otp-server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getSignedInRole() {
  const sessionClient = await createServerSupabaseClient();
  const { data: claimsData, error: claimsError } = await sessionClient.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") return null;

  const adminClient = createAdminAuthClient();
  const { data: profile, error } = await adminClient
    .from("users")
    .select("role")
    .eq("auth_user_id", userId)
    .maybeSingle();
  if (error || !profile) return null;
  return { userId, role: profile.role as string, adminClient };
}

export async function GET() {
  try {
    const actor = await getSignedInRole();
    if (!actor) return NextResponse.json({ error: "Sign in to view university notices." }, { status: 401 });

    let query = actor.adminClient
      .from("notices")
      .select("id,title,body,published,created_at,created_by")
      .order("created_at", { ascending: false })
      .limit(100);
    if (actor.role !== "student_affairs") query = query.eq("published", true);

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ notices: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load university notices:", error);
    return NextResponse.json({ error: "The notice board is temporarily unavailable." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const actor = await getSignedInRole();
    if (!actor) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
    if (actor.role !== "student_affairs") return NextResponse.json({ error: "Student affairs access is required to publish notices." }, { status: 403 });

    const body = await request.json().catch(() => null) as { title?: unknown; body?: unknown; published?: unknown } | null;
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const message = typeof body?.body === "string" ? body.body.trim() : "";
    const published = body?.published !== false;
    if (!title || title.length > 140 || !message || message.length > 8000) {
      return NextResponse.json({ error: "Enter a notice title (1–140 characters) and details (1–8000 characters)." }, { status: 400 });
    }

    const { data, error } = await actor.adminClient
      .from("notices")
      .insert({ title, body: message, published, created_by: actor.userId })
      .select("id,title,body,published,created_at,created_by")
      .single();
    if (error) throw error;
    return NextResponse.json({ notice: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not publish university notice:", error);
    return NextResponse.json({ error: "The notice could not be published. Try again." }, { status: 500 });
  }
}
