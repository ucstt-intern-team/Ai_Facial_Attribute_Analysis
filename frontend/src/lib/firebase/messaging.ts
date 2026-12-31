"use client";

import { getApps, initializeApp } from "firebase/app";
import {
  getMessaging,
  isSupported,
  onMessage,
  onRegistered,
  register,
  unregister,
  type MessagePayload,
  type Messaging,
} from "firebase/messaging";

const FIREBASE_FID_STORAGE_KEY = "facebridge-firebase-fid";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

export const isFirebasePushConfigured = Boolean(
  firebaseConfig.apiKey
    && firebaseConfig.authDomain
    && firebaseConfig.projectId
    && firebaseConfig.messagingSenderId
    && firebaseConfig.appId
    && vapidKey,
);

function getFirebaseApp() {
  if (!isFirebasePushConfigured) {
    throw new Error("Firebase web settings are missing. Add the Firebase config and VAPID key to frontend/.env.");
  }

  return getApps().find((app) => app.name === "[DEFAULT]") ?? initializeApp(firebaseConfig);
}

async function getSupportedMessaging(): Promise<Messaging> {
  if (typeof window === "undefined" || !(await isSupported())) {
    throw new Error("This browser does not support Firebase device notifications.");
  }

  return getMessaging(getFirebaseApp());
}

async function saveInstallationId(fid: string, method: "POST" | "DELETE") {
  const response = await fetch("/api/notifications/devices", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fid }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(result.error || "SSRS could not save this device's notification setting.");
}

export async function enableDeviceNotifications() {
  if (!isFirebasePushConfigured) {
    throw new Error("Firebase web settings are missing. Add the Firebase config and VAPID key to frontend/.env.");
  }
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    throw new Error("This browser does not support device notifications.");
  }

  const permission = Notification.permission === "granted"
    ? "granted"
    : await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error(permission === "denied"
      ? "Notifications are blocked for this site. Allow them in your browser's site settings, then try again."
      : "Allow notifications in your browser to enable device alerts.");
  }

  const messaging = await getSupportedMessaging();
  const serviceWorkerRegistration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", { scope: "/" });
  const fid = await new Promise<string>((resolve, reject) => {
    let settled = false;
    let timeout = 0;
    let unsubscribe = () => {};
    const finish = (callback: () => void) => {
      settled = true;
      window.clearTimeout(timeout);
      unsubscribe();
      callback();
    };
    timeout = window.setTimeout(() => {
      if (settled) return;
      finish(() => reject(new Error("Firebase did not finish registering this browser. Check the VAPID key and service worker, then try again.")));
    }, 15000);
    unsubscribe = onRegistered(messaging, (installationId) => {
      if (settled) return;
      finish(() => resolve(installationId));
    });
    void register(messaging, { vapidKey, serviceWorkerRegistration }).catch((cause: unknown) => {
      if (settled) return;
      finish(() => reject(cause));
    });
  });

  await saveInstallationId(fid, "POST");
  try {
    window.localStorage.setItem(FIREBASE_FID_STORAGE_KEY, fid);
  } catch {
    // The server registration remains valid for this device if storage is blocked.
  }
  return fid;
}

export async function disableDeviceNotifications() {
  const fid = window.localStorage.getItem(FIREBASE_FID_STORAGE_KEY);
  if (!fid) return;

  const messaging = await getSupportedMessaging();
  await unregister(messaging);
  await saveInstallationId(fid, "DELETE");
  window.localStorage.removeItem(FIREBASE_FID_STORAGE_KEY);
}

export function hasStoredFirebaseInstallationId() {
  try {
    return window.localStorage.getItem(FIREBASE_FID_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function getDeviceNotificationState() {
  const fid = hasStoredFirebaseInstallationId();
  if (!fid) return false;

  const response = await fetch(`/api/notifications/devices?fid=${encodeURIComponent(fid)}`, {
    cache: "no-store",
  });
  if (!response.ok) return false;
  const result = await response.json().catch(() => ({})) as { enabled?: boolean };
  return result.enabled === true;
}

export async function listenForForegroundDeviceNotifications(
  onNotification: (payload: MessagePayload) => void,
) {
  if (!isFirebasePushConfigured || typeof window === "undefined" || !(await isSupported())) return () => {};
  const messaging = getMessaging(getFirebaseApp());
  return onMessage(messaging, onNotification);
}

export async function dispatchDeviceNotification(notificationId: string, sharedWorkspaceNotification = false) {
  if (!isFirebasePushConfigured) return;
  const response = await fetch("/api/notifications/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ notificationId, sharedWorkspaceNotification }),
    cache: "no-store",
  });
  // A notification can outlive the session that created it, especially on sign-out.
  // There is no device delivery to perform once the session has ended.
  if (response.status === 401) return;
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(result.error || "Could not send a device notification.");
  }
}
