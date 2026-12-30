"use client";

import { useEffect } from "react";
import { listenForForegroundDeviceNotifications } from "@/lib/firebase/messaging";

export default function ForegroundDeviceNotifications() {
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let active = true;
    void listenForForegroundDeviceNotifications((payload) => {
      const data = payload.data ?? {};
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const href = typeof data.href === "string" && data.href.startsWith("/") && !data.href.startsWith("//")
        ? data.href
        : "/notifications";
      void navigator.serviceWorker.ready.then((registration) => registration.showNotification(data.title || "SSRS", {
        body: data.body || "You have a new alert.",
        icon: "/ssrs-icon-192.png",
        data: { href },
      })).catch((error: unknown) => {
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
      unsubscribe?.();
    };
  }, []);

  return null;
}
