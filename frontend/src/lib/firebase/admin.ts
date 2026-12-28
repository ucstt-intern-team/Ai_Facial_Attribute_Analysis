import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { createAdminAuthClient } from "@/lib/auth-otp-server";

type DeviceNotification = {
  title: string;
  body: string;
  href?: string | null;
  notificationId: string;
};

function getFirebaseAdminMessaging() {
  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawServiceAccount) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured on the server.");
  }

  let serviceAccount: { project_id?: string; client_email?: string; private_key?: string };
  try {
    serviceAccount = JSON.parse(rawServiceAccount) as typeof serviceAccount;
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain the full service-account JSON object.");
  }
  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("The Firebase service-account JSON is missing project_id, client_email, or private_key.");
  }

  const existing = getApps().find((app) => app.name === "facebridge-notifications");
  const app = existing ?? initializeApp({
    credential: cert({
      projectId: serviceAccount.project_id,
      clientEmail: serviceAccount.client_email,
      privateKey: serviceAccount.private_key.replace(/\\n/g, "\n"),
    }),
    projectId: serviceAccount.project_id,
  }, "facebridge-notifications");
  return getMessaging(app);
}

export async function sendDeviceNotificationToUser(userId: string, notification: DeviceNotification) {
  const admin = createAdminAuthClient();
  const { data: devices, error } = await admin
    .from("notification_devices")
    .select("fid")
    .eq("user_id", userId);
  if (error) throw error;
  if (!devices?.length) return { sent: 0, failed: 0 };

  const messaging = getFirebaseAdminMessaging();
  const data = {
    title: notification.title.slice(0, 120),
    body: notification.body.slice(0, 500),
    href: notification.href || "/notifications",
    notificationId: notification.notificationId,
  };
  let sent = 0;
  let failed = 0;
  const staleFids: string[] = [];

  await Promise.all(devices.map(async ({ fid }) => {
    try {
      await messaging.send({ fid, data });
      sent += 1;
    } catch (cause) {
      failed += 1;
      const code = typeof cause === "object" && cause !== null && "code" in cause
        ? String((cause as { code?: unknown }).code)
        : "unknown";
      if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") {
        staleFids.push(fid);
      } else {
        console.error("Firebase could not deliver a FaceBridge device notification:", { code });
      }
    }
  }));

  if (staleFids.length) {
    const { error: cleanupError } = await admin.from("notification_devices").delete().in("fid", staleFids);
    if (cleanupError) console.error("Could not remove expired Firebase device registrations:", cleanupError.message);
  }
  return { sent, failed };
}
