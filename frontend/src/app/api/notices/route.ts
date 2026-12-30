import { NextResponse } from "next/server";
import { createAdminAuthClient } from "@/lib/auth-otp-server";
import { sendDeviceNotificationToUser } from "@/lib/firebase/admin";
import { getRequestOrigin } from "@/lib/request-origin";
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

    let notificationWarning: string | null = null;
    if (published) {
      const { data: recipients, error: recipientsError } = await actor.adminClient
        .from("users")
        .select("auth_user_id")
        .not("auth_user_id", "is", null);
      if (recipientsError) {
        console.error("The notice was published, but its recipients could not be loaded:", recipientsError.message);
        notificationWarning = "The notice was published, but recipient notifications could not be created.";
      }

      const notificationRows = (recipients ?? [])
        .filter((recipient): recipient is { auth_user_id: string } => typeof recipient.auth_user_id === "string")
        .map((recipient) => ({
          user_id: recipient.auth_user_id,
          category: "notice",
          event_type: "notice_published",
          title: data.title.slice(0, 120),
          message: data.body.length > 450 ? `${data.body.slice(0, 447)}…` : data.body,
          href: "/notices",
        }));

      if (notificationRows.length) {
        const { data: notifications, error: notificationError } = await actor.adminClient
          .from("notifications")
          .insert(notificationRows)
          .select("id,user_id,title,message,href");
        if (notificationError) {
          console.error("The notice was published, but its notification feed rows could not be saved:", notificationError.message);
          notificationWarning = "The notice was published, but the notification feed needs its SQL migration.";
        } else {
          const targetOrigin = getRequestOrigin(request);
          await Promise.all((notifications ?? []).map((notification) =>
            sendDeviceNotificationToUser(notification.user_id, {
              title: notification.title,
              body: notification.message,
              href: notification.href,
              notificationId: notification.id,
            }, targetOrigin).catch((pushError: unknown) => {
              console.error("Could not send this notice through Firebase:", pushError);
            }),
          ));
        }
      }
    }
    return NextResponse.json({ notice: data, notificationWarning }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not publish university notice:", error);
    return NextResponse.json({ error: "The notice could not be published. Try again." }, { status: 500 });
  }
}
