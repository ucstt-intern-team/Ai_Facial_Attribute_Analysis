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
      const notification = new Notification(data.title || "FaceBridge", {
        body: data.body || "You have a new alert.",
        icon: "/facebridge-logo1.jpeg",
        data: { href: data.href || "/notifications" },
      });
      notification.onclick = () => {
        window.focus();
        const href = typeof data.href === "string" && data.href.startsWith("/") && !data.href.startsWith("//")
          ? data.href
          : "/notifications";
        window.location.assign(href);
        notification.close();
      };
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
