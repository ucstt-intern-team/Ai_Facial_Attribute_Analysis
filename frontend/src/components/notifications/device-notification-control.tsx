"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, LoaderCircle } from "lucide-react";
import {
  disableDeviceNotifications,
  enableDeviceNotifications,
  getDeviceNotificationState,
  isFirebasePushConfigured,
} from "@/lib/firebase/messaging";

export default function DeviceNotificationControl() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    if (isFirebasePushConfigured && "Notification" in window) {
      void getDeviceNotificationState().then((value) => {
        if (active) setEnabled(value && Notification.permission === "granted");
      }).catch(() => {});
    }
    return () => { active = false; };
  }, []);

  async function toggle() {
    setBusy(true);
    setMessage("");
    try {
      if (enabled) {
        await disableDeviceNotifications();
        setEnabled(false);
        setMessage("Firebase notifications are off for this site on this browser.");
      } else {
        await enableDeviceNotifications();
        setEnabled(true);
        setMessage("Firebase notifications are enabled for this site on this browser.");
      }
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not update device notification settings.");
    } finally {
      setBusy(false);
    }
  }

  if (!isFirebasePushConfigured) {
    return <p className="max-w-[250px] text-[11px] leading-4 text-slate-500 dark:text-slate-400">Add Firebase web settings to enable device alerts.</p>;
  }

  return (
    <div className="flex max-w-[290px] flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-3.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60 dark:border-blue-900 dark:bg-slate-800 dark:text-blue-200 dark:hover:bg-slate-700"
      >
        {busy ? <LoaderCircle size={14} className="animate-spin" /> : enabled ? <BellOff size={14} /> : <Bell size={14} />}
        {busy ? "Updating…" : enabled ? "Turn off Firebase alerts" : "Enable Firebase alerts"}
      </button>
      {message && <p role="status" className="text-[10px] leading-4 text-slate-500 dark:text-slate-400">{message}</p>}
    </div>
  );
}
