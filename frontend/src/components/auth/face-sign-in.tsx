"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, Camera, CheckCircle2, LoaderCircle, Mail, RotateCcw, ScanFace, VideoOff } from "lucide-react";
import FaceFrameGuide from "@/components/auth/face-frame-guide";
import { createClient } from "@/lib/supabase/client";
import { startLoginExpiry } from "@/lib/login-type";
import { EMAIL_HTML_PATTERN, EMAIL_PATTERN } from "@/lib/auth-validation";
import { dispatchDeviceNotification } from "@/lib/firebase/messaging";

const FRAME_CAPTURE_COUNT = 24;

type Props = {
  onAuthenticated: () => void;
  onUsePassword: () => void;
};

export default function FaceSignIn({ onAuthenticated, onUsePassword }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [challengeId, setChallengeId] = useState("");
  const [captureProgress, setCaptureProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const emailError = emailTouched && !EMAIL_PATTERN.test(email.trim())
    ? "Enter a valid email address, such as name@example.com."
    : "";

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  function captureFrame(video: HTMLVideoElement): Promise<Blob> {
    const scale = Math.min(1, 1280 / video.videoWidth);
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return Promise.reject(new Error("The camera frame could not be captured."));
    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, width, height);
    return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The camera frame could not be encoded. Please try again.")), "image/jpeg", 0.88));
  }

  async function startCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setEmailTouched(true);
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let cameraStream = streamRef.current;
      if (!cameraStream) {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access is unavailable. Use a modern browser on localhost or HTTPS.");
        }
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = cameraStream;
        setStream(cameraStream);
      }

      const response = await fetch("/api/face/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({})) as { error?: string; detail?: string; challenge_id?: string };
      if (!response.ok || !result.challenge_id) {
        throw new Error(result.error || result.detail || "Could not start face verification.");
      }
      setEmail(normalizedEmail);
      setChallengeId(result.challenge_id);
      setNotice("Camera ready. Face the camera and keep your full face inside the green guide.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start face verification.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyFace() {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !challengeId) {
      setError("Wait until the camera preview is clear, then start the face check again.");
      return;
    }

    setBusy(true);
    setError("");
    setCaptureProgress(0);
    setNotice("Get ready. Blink slowly once while the frame counter runs, keeping your head forward.");
    try {
      const frames: Blob[] = [];
      await new Promise((resolve) => window.setTimeout(resolve, 500));
      for (let index = 0; index < FRAME_CAPTURE_COUNT; index += 1) {
        frames.push(await captureFrame(video));
        setCaptureProgress(index + 1);
        if (index < FRAME_CAPTURE_COUNT - 1) await new Promise((resolve) => window.setTimeout(resolve, 100));
      }
      setNotice("Blink check complete. Comparing your face templates…");

      const formData = new FormData();
      formData.set("email", email.trim().toLowerCase());
      formData.set("challenge_id", challengeId);
      frames.forEach((frame, index) => formData.append("frames", frame, `face-${index + 1}.jpg`));
      const response = await fetch("/api/face/verify", { method: "POST", body: formData, cache: "no-store" });
      const result = await response.json().catch(() => ({})) as { error?: string; token_hash?: string };
      if (!response.ok || !result.token_hash) {
        throw new Error(result.error || "Face verification failed. Check your email and try again.");
      }

      const supabase = createClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.verifyOtp({
        token_hash: result.token_hash,
        type: "magiclink",
      });
      if (sessionError) throw new Error("Face matched, but Supabase could not complete sign-in. Try your password instead.");
      const completeResponse = await fetch("/api/auth/otp/complete", { method: "POST", cache: "no-store" });
      const completeResult = await completeResponse.json().catch(() => ({})) as { error?: string };
      if (!completeResponse.ok) {
        throw new Error(completeResult.error || "Face matched, but Campus Enrollment could not finish your secure session.");
      }
      if (sessionData.session) startLoginExpiry();
      if (sessionData.user) {
        try {
          const { data: notification, error: notificationError } = await supabase.from("notifications").insert({
            user_id: sessionData.user.id,
            category: "security",
            event_type: "face_sign_in",
            title: "Face sign-in completed",
            message: "Your Campus Enrollment account was signed in with face verification.",
            href: "/setting",
          }).select("id").single();
          if (notificationError) console.error("Could not save face sign-in alert:", notificationError.message);
          else if (notification) void dispatchDeviceNotification(notification.id).catch((pushError: unknown) => console.error("Could not dispatch face sign-in device alert:", pushError));
        } catch (notificationError) {
          console.error("Could not save face sign-in alert:", notificationError);
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      onAuthenticated();
    } catch (cause) {
      setNotice("");
      setCaptureProgress(0);
      setError(cause instanceof Error ? cause.message : "Face verification failed. Please try again.");
      setChallengeId("");
    } finally {
      setBusy(false);
    }
  }

  function resetCheck() {
    setChallengeId("");
    setError("");
    setNotice("");
  }

  return (
    <div className="space-y-4">
      <form noValidate onSubmit={(event) => void startCheck(event)} className="space-y-4">
        <label className="mb-2 block text-xs font-semibold tracking-wide text-slate-300" htmlFor="face-login-email">EMAIL ADDRESS</label>
        <div className="relative">
          <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70" />
          <input
            id="face-login-email"
            required
            type="email"
            pattern={EMAIL_HTML_PATTERN}
            maxLength={150}
            autoComplete="email"
            value={email}
            onBlur={() => setEmailTouched(true)}
            onChange={(event) => setEmail(event.target.value)}
            disabled={Boolean(challengeId) || busy}
            placeholder="name@example.com"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "face-login-email-error" : undefined}
            className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-cyan-400/60 focus:ring-4 focus:ring-cyan-400/10 disabled:opacity-60"
          />
        </div>
        {emailError && <p id="face-login-email-error" role="alert" className="-mt-2 text-xs text-rose-300">{emailError}</p>}
        {!challengeId ? (
          <button type="submit" disabled={busy} className="group relative flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border border-blue-300/30 bg-gradient-to-r from-[#2864E8] via-[#3578F6] to-[#2455D8] text-sm font-semibold text-white shadow-[0_10px_35px_rgba(37,99,235,0.25)] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60">
            {busy ? <><LoaderCircle size={16} className="animate-spin" /> Preparing camera check…</> : <><Camera size={17} /> Start face verification</>}
          </button>
        ) : (
          <button type="button" onClick={() => void verifyFace()} disabled={busy} className="group relative flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border border-blue-300/30 bg-gradient-to-r from-[#2864E8] via-[#3578F6] to-[#2455D8] text-sm font-semibold text-white shadow-[0_10px_35px_rgba(37,99,235,0.25)] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60">
            {busy ? <><LoaderCircle size={16} className="animate-spin" /> Capturing and verifying…</> : <><ScanFace size={17} /> Blink once &amp; verify face</>}
          </button>
        )}
      </form>

      {stream && <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-[#071322]">
        <video ref={videoRef} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" />
        <FaceFrameGuide instruction={challengeId ? "Look forward · blink slowly when the counter starts" : undefined} />
        {challengeId && <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/10 bg-[#071322]/80 px-3 py-2.5 text-center text-[11px] leading-5 text-blue-50 backdrop-blur">{busy && captureProgress > 0 ? `Capturing frame ${captureProgress}/${FRAME_CAPTURE_COUNT} — blink once now.` : "Press the button, then blink slowly once while the frame counter runs. Keep your head still. The check expires in two minutes."}</div>}
      </div>}

      {notice && <p role="status" className="flex items-start gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-3.5 py-3 text-xs leading-5 text-cyan-100"><CheckCircle2 size={15} className="mt-0.5 shrink-0" />{notice}</p>}
      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3.5 py-3 text-xs leading-5 text-rose-200"><AlertCircle size={15} className="mt-0.5 shrink-0" />{error}</p>}

      {challengeId && <button type="button" onClick={resetCheck} disabled={busy} className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 px-3 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.06] disabled:opacity-50"><RotateCcw size={13} /> Use another email</button>}
      {!stream && <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-3 text-[11px] leading-5 text-slate-400"><VideoOff size={14} className="mt-0.5 shrink-0 text-cyan-300" />Face sign-in needs camera access and an enrolled face profile. You can still choose email and password.</div>}
      <button type="button" onClick={onUsePassword} className="w-full py-1 text-center text-xs font-semibold text-cyan-300 transition hover:text-cyan-100">Use email and password instead</button>
    </div>
  );
}
