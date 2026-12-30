import { NextResponse } from "next/server";
import { createAdminAuthClient } from "@/lib/auth-otp-server";
import { removePrivateMedia, writePrivateMedia } from "@/lib/private-media";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AppRole } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in before saving recognition history." }, { status: 401 });

  let savedPath: string | null = null;
  try {
    const { data: profile, error: profileError } = await createAdminAuthClient()
      .from("users")
      .select("role")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (profile?.role !== "student" && profile?.role !== "student_affairs") {
      return NextResponse.json({ error: "Your account does not have a student profile." }, { status: 403 });
    }

    const form = await request.formData();
    const file = form.get("image");
    const resultText = form.get("resultText");
    const rawResultData = form.get("resultData");
    if (!(file instanceof File) || typeof resultText !== "string" || typeof rawResultData !== "string") {
      return NextResponse.json({ error: "The recognition result is missing its image or analysis data." }, { status: 400 });
    }
    if (resultText.trim().length < 1 || resultText.length > 10000 || rawResultData.length > 2_000_000) {
      return NextResponse.json({ error: "The recognition result is too large or incomplete." }, { status: 400 });
    }

    let resultData: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(rawResultData);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !Array.isArray((parsed as { faces?: unknown }).faces)) {
        throw new Error("invalid");
      }
      resultData = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "The recognition analysis data is invalid." }, { status: 400 });
    }

    savedPath = await writePrivateMedia({
      userId: user.id,
      role: profile.role as AppRole,
      kind: "recognition",
      file,
      maxBytes: 10 * 1024 * 1024,
    });
    const faceCount = (resultData.faces as unknown[]).length;
    const { data, error } = await supabase
      .from("recognition_history")
      .insert({
        user_id: user.id,
        result_text: resultText.trim(),
        face_count: faceCount,
        result_data: resultData,
        image_path: savedPath,
      })
      .select("id,user_id,result_text,face_count,result_data,created_at,image_path")
      .single();
    if (error) throw error;

    return NextResponse.json({ history: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    if (savedPath) {
      await removePrivateMedia(savedPath, user.id, "recognition").catch(() => {});
    }
    console.error("Could not save private recognition history:", cause);
    const message = cause instanceof Error ? cause.message : "Could not save recognition history.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
