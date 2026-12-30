import { NextResponse } from "next/server";
import { createAdminAuthClient } from "@/lib/auth-otp-server";
import { mediaContentType, readPrivateMedia, removePrivateMedia, resolveOwnedMediaPath, writePrivateMedia } from "@/lib/private-media";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AppRole } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getRole(userId: string): Promise<AppRole | null> {
  const { data, error } = await createAdminAuthClient()
    .from("users")
    .select("role")
    .eq("auth_user_id", userId)
    .maybeSingle();
  if (error || (data?.role !== "student" && data?.role !== "student_affairs")) return null;
  return data.role;
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in to view this profile picture." }, { status: 401 });
  const path = user.user_metadata?.avatar_path;
  if (typeof path !== "string") return new NextResponse(null, { status: 404 });
  const image = await readPrivateMedia(path, user.id, "profile");
  if (!image) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(image), {
    headers: {
      "Content-Type": mediaContentType(path),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in to save a profile picture." }, { status: 401 });

  try {
    const role = await getRole(user.id);
    if (!role) return NextResponse.json({ error: "A student profile is required to save a picture." }, { status: 403 });
    const form = await request.formData();
    const file = form.get("image");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a profile picture first." }, { status: 400 });
    const path = await writePrivateMedia({ userId: user.id, role, kind: "profile", file, maxBytes: 5 * 1024 * 1024 });
    return NextResponse.json({ path }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Could not save this profile picture.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// Called after the profile change has been saved, or to discard an unused upload.
export async function DELETE(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in to remove a profile picture." }, { status: 401 });
  const body = await request.json().catch(() => null) as { path?: unknown } | null;
  const path = body?.path;
  if (typeof path !== "string" || !resolveOwnedMediaPath(path, user.id, "profile")) {
    return NextResponse.json({ error: "The profile picture path is invalid." }, { status: 400 });
  }
  if (user.user_metadata?.avatar_path === path) {
    return NextResponse.json({ error: "The current profile picture cannot be removed." }, { status: 409 });
  }
  try {
    await removePrivateMedia(path, user.id, "profile");
    return NextResponse.json({ success: true });
  } catch (cause) {
    console.error("Could not remove an unused local profile picture:", cause);
    return NextResponse.json({ error: "Could not remove the unused picture." }, { status: 500 });
  }
}
