import { NextResponse } from "next/server";
import { createAdminAuthClient } from "@/lib/auth-otp-server";
import { getRequestOrigin } from "@/lib/request-origin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function getAuthenticatedUserId() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user?.id ?? null;
}

function validFid(fid: unknown): fid is string {
  return typeof fid === "string" && fid.length >= 10 && fid.length <= 256 && /^[A-Za-z0-9_-]+$/.test(fid);
}

export async function GET(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to manage device notifications." }, { status: 401 });

  const fid = new URL(request.url).searchParams.get("fid");
  const origin = getRequestOrigin(request);
  if (!validFid(fid)) return NextResponse.json({ enabled: false }, { headers: { "Cache-Control": "no-store" } });

  const { data, error } = await createAdminAuthClient()
    .from("notification_devices")
    .select("fid")
    .eq("user_id", userId)
    .eq("fid", fid)
    .eq("origin", origin)
    .maybeSingle();
  if (error) {
    console.error("Could not check Firebase device registration:", error.message);
    return NextResponse.json({ error: "Could not check this device's notification setting." }, { status: 500 });
  }
  return NextResponse.json({ enabled: Boolean(data) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to enable device notifications." }, { status: 401 });
  const origin = getRequestOrigin(request);

  const body = await request.json().catch(() => ({})) as { fid?: unknown };
  if (!validFid(body.fid)) return NextResponse.json({ error: "Firebase returned an invalid device ID." }, { status: 400 });

  const { error } = await createAdminAuthClient().from("notification_devices").upsert({
    fid: body.fid,
    user_id: userId,
    origin,
    user_agent: request.headers.get("user-agent")?.slice(0, 500) ?? null,
    updated_at: new Date().toISOString(),
  }, { onConflict: "fid,origin" });
  if (error) {
    console.error("Could not save Firebase device registration:", error.message);
    return NextResponse.json({ error: "Could not save this device. Apply the Firebase device SQL migration, then try again." }, { status: 500 });
  }

  return NextResponse.json({ enabled: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to disable device notifications." }, { status: 401 });
  const origin = getRequestOrigin(request);

  const body = await request.json().catch(() => ({})) as { fid?: unknown };
  if (!validFid(body.fid)) return NextResponse.json({ error: "Firebase returned an invalid device ID." }, { status: 400 });

  const { error } = await createAdminAuthClient()
    .from("notification_devices")
    .delete()
    .eq("user_id", userId)
    .eq("fid", body.fid)
    .eq("origin", origin);
  if (error) {
    console.error("Could not remove Firebase device registration:", error.message);
    return NextResponse.json({ error: "Could not remove this device from notifications." }, { status: 500 });
  }

  return NextResponse.json({ enabled: false }, { headers: { "Cache-Control": "no-store" } });
}
