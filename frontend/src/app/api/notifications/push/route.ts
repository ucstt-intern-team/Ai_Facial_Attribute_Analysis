import { NextResponse } from "next/server";
import { createAdminAuthClient } from "@/lib/auth-otp-server";
import { sendDeviceNotificationToUser } from "@/lib/firebase/admin";
import { getRequestOrigin } from "@/lib/request-origin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type PushRequest = { notificationId?: unknown; sharedWorkspaceNotification?: unknown };

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const user = authData.user;
  if (authError || !user) return NextResponse.json({ error: "Sign in to send device notifications." }, { status: 401 });

  const body = await request.json().catch(() => ({})) as PushRequest;
  if (typeof body.notificationId !== "string" || body.notificationId.length > 80) {
    return NextResponse.json({ error: "A valid notification ID is required." }, { status: 400 });
  }

  try {
    const targetOrigin = getRequestOrigin(request);
    if (body.sharedWorkspaceNotification === true) {
      const admin = createAdminAuthClient();
      const { data: profile, error: profileError } = await admin
        .from("users")
        .select("role")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (profile?.role !== "student_affairs") return NextResponse.json({ error: "Only Student Affairs can send university notifications." }, { status: 403 });

      const { data: notification, error: notificationError } = await admin
        .from("workspace_notifications")
        .select("id,title,message,href")
        .eq("id", body.notificationId)
        .maybeSingle();
      if (notificationError) throw notificationError;
      if (!notification) return NextResponse.json({ error: "Workspace notification was not found." }, { status: 404 });

      const { data: admins, error: adminsError } = await admin
        .from("users")
        .select("auth_user_id")
        .eq("role", "student_affairs")
        .not("auth_user_id", "is", null);
      if (adminsError) throw adminsError;
      const results = await Promise.all((admins ?? []).map((row) => sendDeviceNotificationToUser(row.auth_user_id, {
        title: notification.title,
        body: notification.message,
        href: notification.href,
        notificationId: notification.id,
      }, targetOrigin).catch((error: unknown) => {
        console.error("Could not send a workspace device notification:", error);
        return { sent: 0, failed: 1 };
      })));
      return NextResponse.json({ sent: results.reduce((total, result) => total + result.sent, 0) });
    }

    const { data: notification, error: notificationError } = await supabase
      .from("notifications")
      .select("id,title,message,href")
      .eq("id", body.notificationId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (notificationError) throw notificationError;
    if (!notification) return NextResponse.json({ error: "Notification was not found." }, { status: 404 });

    const result = await sendDeviceNotificationToUser(user.id, {
      title: notification.title,
      body: notification.message,
      href: notification.href,
      notificationId: notification.id,
    }, targetOrigin);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Could not dispatch SSRS device notification:", error);
    return NextResponse.json({ error: "Could not deliver this device notification. Check Firebase server setup." }, { status: 502 });
  }
}
