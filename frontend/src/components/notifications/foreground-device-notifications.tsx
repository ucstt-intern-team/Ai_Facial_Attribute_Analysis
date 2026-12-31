"use client";

import { useEffect } from "react";
import { isFirebasePushConfigured, listenForForegroundDeviceNotifications } from "@/lib/firebase/messaging";
import { isNotificationSoundEnabled, playNotificationSound, unlockNotificationSound } from "@/lib/notification-sound";

export default function ForegroundDeviceNotifications() {
  useEffect(() => {
    if (!isFirebasePushConfigured) return;
    let unsubscribe: (() => void) | undefined;
    let active = true;
    const unlockSound = () => {
      if (isNotificationSoundEnabled()) void unlockNotificationSound();
    };
    window.addEventListener("pointerdown", unlockSound, true);
    window.addEventListener("keydown", unlockSound, true);
    void listenForForegroundDeviceNotifications((payload) => {
      const data = payload.data ?? {};
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const href = typeof data.href === "string" && data.href.startsWith("/") && !data.href.startsWith("//")
        ? data.href
        : "/notifications";
      void (async () => {
        await playNotificationSound({ notificationId: data.notificationId }).catch(() => false);
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification(data.title || "SSRS", {
          body: data.body || "You have a new alert.",
          icon: "/ssrs-icon-192.png",
          silent: true,
          data: { href },
        });
      })().catch((error: unknown) => {
        console.error("Could not display a Firebase notification from the service worker:", error);
      });
    }).then((stop) => {
      if (active) unsubscribe = stop;
      else stop();
    }).catch((error: unknown) => {
      console.error("Could not start foreground Firebase notifications:", error);
    });
    return () => {
      active = false;
      window.removeEventListener("pointerdown", unlockSound, true);
      window.removeEventListener("keydown", unlockSound, true);
      unsubscribe?.();
    };
  }, []);

  return null;
}
