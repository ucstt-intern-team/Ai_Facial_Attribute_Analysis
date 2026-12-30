import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { subMinutes } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";
import { EMAIL_PATTERN } from "@/lib/auth-validation";
import { sendDeviceNotificationToUser } from "@/lib/firebase/admin";
import { getRequestOrigin } from "@/lib/request-origin";

export const runtime = "nodejs";

const windowMap = new Map<string, { count: number; expiresAt: number }>();
const ipWindowMs = 60_000;
const emailWindowMs = 15 * 60_000;
const maxPerIpPerMinute = 20;

function genericResponse() {
  return NextResponse.json({ ok: true }, { status: 202, headers: { "Cache-Control": "no-store" } });
}

function exceedsLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (windowMap.size > 1000) {
    for (const [entryKey, entry] of windowMap) {
      if (entry.expiresAt <= now) windowMap.delete(entryKey);
    }
  }
  const current = windowMap.get(key);
  if (!current || current.expiresAt <= now) {
    windowMap.set(key, { count: 1, expiresAt: now + windowMs });
    return false;
  }
  current.count += 1;
  return current.count > limit;
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return genericResponse();
  }

  const email = typeof payload === "object" && payload !== null && "email" in payload && typeof payload.email === "string"
    ? payload.email.trim().toLowerCase()
    : "";
  if (!EMAIL_PATTERN.test(email)) return genericResponse();

  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientIp = forwardedFor || request.headers.get("x-real-ip") || "unknown";
  if (exceedsLimit(`ip:${clientIp}`, maxPerIpPerMinute, ipWindowMs)) return genericResponse();
  if (exceedsLimit(`email:${email}`, 1, emailWindowMs)) return genericResponse();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Failed sign-in alerts require server-side Supabase service credentials.");
    return genericResponse();
  }

  try {
    const admin = createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: profile, error: profileError } = await admin
      .from("users")
      .select("auth_user_id")
      .eq("email", email)
      .not("auth_user_id", "is", null)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!profile?.auth_user_id) return genericResponse();

    const recentSince = subMinutes(new Date(), 15).toISOString();
    const { count, error: recentError } = await admin
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.auth_user_id)
      .eq("event_type", "failed_sign_in_attempt")
      .gte("created_at", recentSince);
    if (recentError) throw recentError;
    if ((count ?? 0) > 0) return genericResponse();

    const { data: notification, error: insertError } = await admin.from("notifications").insert({
      user_id: profile.auth_user_id,
      category: "security",
      event_type: "failed_sign_in_attempt",
      title: "Unsuccessful sign-in attempt",
      message: "Someone tried to sign in to your account with an incorrect password. If this was not you, reset your password.",
      href: "/setting",
    }).select("id,title,message,href").single();
    if (insertError) throw insertError;
    if (notification) {
      try {
        await sendDeviceNotificationToUser(profile.auth_user_id, {
          title: notification.title,
          body: notification.message,
          href: notification.href,
          notificationId: notification.id,
        }, getRequestOrigin(request));
      } catch (pushError) {
        console.error("Could not send failed sign-in device notification:", pushError);
      }
    }
  } catch (error) {
    console.error("Could not record a failed sign-in alert:", error);
  }

  return genericResponse();
}
