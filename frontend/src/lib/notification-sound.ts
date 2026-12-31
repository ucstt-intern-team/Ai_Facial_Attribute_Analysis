"use client";

const SOUND_KEY = "ssrs:notification-sound";
const LAST_SOUND_KEY = "ssrs:last-notification-sound";
let context: AudioContext | undefined;

export function isNotificationSoundEnabled() {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setNotificationSoundEnabled(enabled: boolean) {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? "on" : "off");
  } catch {
    // Browser storage may be unavailable.
  }
}

function getAudioContext() {
  if (typeof window === "undefined") return undefined;
  const AudioContextClass = window.AudioContext
    || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return undefined;
  try {
    if (!context || context.state === "closed") context = new AudioContextClass();
    return context;
  } catch {
    return undefined;
  }
}

export async function unlockNotificationSound() {
  try {
    const audio = getAudioContext();
    if (!audio) return false;
    if (audio.state === "suspended") await audio.resume();
    return audio.state === "running";
  } catch {
    return false;
  }
}

export async function playNotificationSound(options: { test?: boolean; notificationId?: string } = {}) {
  if (!options.test && (!isNotificationSoundEnabled() || document.visibilityState !== "visible")) return false;
  const currentAudio = getAudioContext();
  // Browsers may block audio until the user interacts with the page.
  if (!currentAudio || (!options.test && currentAudio.state !== "running")) return false;
  if (!options.test && options.notificationId) {
    try {
      if (window.localStorage.getItem(LAST_SOUND_KEY) === options.notificationId) return false;
    } catch { /* Continue without cross-tab deduplication. */ }
  }
  if (!(await unlockNotificationSound())) return false;
  const audio = context;
  if (!audio) return false;
  if (!options.test && options.notificationId) {
    try {
      if (window.localStorage.getItem(LAST_SOUND_KEY) === options.notificationId) return false;
      window.localStorage.setItem(LAST_SOUND_KEY, options.notificationId);
    } catch { /* Continue without cross-tab deduplication. */ }
  }
  const start = audio.currentTime;
  for (const [offset, frequency] of [[0, 660], [0.13, 880]]) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const time = start + offset;
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.12, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.21);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  return true;
}
