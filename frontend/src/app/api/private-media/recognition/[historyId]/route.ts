import { NextResponse } from "next/server";
import { mediaContentType, readPrivateMedia, removePrivateMedia } from "@/lib/private-media";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ historyId: string }> };

async function getOwnedHistory(historyId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { response: NextResponse.json({ error: "Sign in to access this image." }, { status: 401 }) };
  if (!/^[0-9a-f-]{36}$/i.test(historyId)) return { response: new NextResponse(null, { status: 404 }) };
  const { data, error } = await supabase
    .from("recognition_history")
    .select("id,image_path")
    .eq("id", historyId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return { response: new NextResponse(null, { status: 404 }) };
  return { supabase, user, row: data };
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { historyId } = await context.params;
    const result = await getOwnedHistory(historyId);
    if ("response" in result) return result.response;
    if (typeof result.row.image_path !== "string") return new NextResponse(null, { status: 404 });
    const image = await readPrivateMedia(result.row.image_path, result.user.id, "recognition");
    if (!image) return new NextResponse(null, { status: 404 });
    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": mediaContentType(result.row.image_path),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Could not read a private recognition image:", error);
    return NextResponse.json({ error: "Could not read this recognition image." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { historyId } = await context.params;
    const result = await getOwnedHistory(historyId);
    if ("response" in result) return result.response;

    const { error } = await result.supabase
      .from("recognition_history")
      .delete()
      .eq("id", historyId)
      .eq("user_id", result.user.id);
    if (error) throw error;
    if (typeof result.row.image_path === "string"
      && (result.row.image_path.startsWith("student/") || result.row.image_path.startsWith("student_affairs/"))) {
      await removePrivateMedia(result.row.image_path, result.user.id, "recognition").catch((cause) => {
        console.error("Could not remove the unused local recognition image:", cause);
      });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not delete private recognition history:", error);
    return NextResponse.json({ error: "Could not delete this history item." }, { status: 500 });
  }
}
