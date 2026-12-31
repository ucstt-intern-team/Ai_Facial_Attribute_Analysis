"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  isNotificationSoundEnabled,
  playNotificationSound,
  setNotificationSoundEnabled,
  unlockNotificationSound,
} from "@/lib/notification-sound";

export default function NotificationSoundControl() {
  const [enabled, setEnabled] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const sync = () => setEnabled(isNotificationSoundEnabled());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function toggle() {
    const next = !enabled;
    setNotificationSoundEnabled(next);
    setEnabled(next);
    setMessage(next ? "Notification sound is on for this browser." : "Notification sound is off for this browser.");
    if (next) void unlockNotificationSound();
  }

  async function testSound() {
    const played = await playNotificationSound({ test: true });
    setMessage(played ? "Test sound played." : "Sound could not play. Check your browser and device audio settings.");
  }

  const buttonClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-3.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-50 dark:border-blue-900 dark:bg-slate-800 dark:text-blue-200 dark:hover:bg-slate-700";
  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={enabled} onClick={toggle} className={buttonClass}>
          {enabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          Sound {enabled ? "on" : "off"}
        </button>
        <button type="button" onClick={() => void testSound()} className={buttonClass}>Test sound</button>
      </div>
      {message && <p role="status" className="text-[10px] text-slate-500 dark:text-slate-400">{message}</p>}
    </div>
  );
}
