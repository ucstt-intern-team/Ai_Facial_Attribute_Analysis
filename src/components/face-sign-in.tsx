"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, LoaderCircle, RotateCcw, ScanFace, Video, VideoOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type FaceChallenge = { challenge_id: string; poses: string[] };
type Props = { onAuthenticated: () => void; onUsePassword: () => void };

const poseLabels: Record<string, string> = {
  forward: "Looking forward",
  left: "Looking left",
  right: "Looking right",
  up: "Looking up",
  down: "Looking down",
};

export default function FaceSignIn({ onAuthenticated, onUsePassword }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState<FaceChallenge | null>(null);
  const [frames, setFrames] = useState<Blob[]>([]);
  const [cameraReady, setCameraReady] = useState(false);
  const [starting, setStarting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current;
  }, [cameraReady]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraReady(false);
  }

  async function startCheck() {
    if (!email.trim() || !email.includes("@")) {
      setError("Enter the email address used when you enrolled your face.");
      return;
    }
    setStarting(true);
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is unavailable. Use localhost or HTTPS in a modern browser.");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      setCameraReady(true);

      const response = await fetch("/api/face/challenge", { method: "POST" });
      const result = await response.json().catch(() => ({})) as FaceChallenge & { error?: string };
      if (!response.ok || !result.challenge_id || !Array.isArray(result.poses)) throw new Error(result.error || "Could not start the face check.");
      setChallenge({ challenge_id: result.challenge_id, poses: result.poses });
      setFrames([]);
    } catch (cause) {
      stopCamera();
      setError(cause instanceof Error ? cause.message : "Could not start the face check.");
    } finally {
      setStarting(false);
    }
  }

  async function capturePose() {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !challenge) {
      setError("Wait until the camera preview is ready, then try again.");
      return;
    }
    const poseIndex = frames.length;
    if (poseIndex >= challenge.poses.length) return;

    const scale = Math.min(1, 1280 / video.videoWidth);
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("The camera frame could not be captured.");
      return;
    }
    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) {
      setError("The camera frame could not be encoded. Try again.");
      return;
    }
    setFrames((current) => [...current, blob]);
    setError("");
  }

  function restart() {
    stopCamera();
    setChallenge(null);
    setFrames([]);
    setError("");
  }

  async function verifyFace() {
    if (!challenge || frames.length !== challenge.poses.length) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("email", email.trim().toLowerCase());
      body.append("challenge_id", challenge.challenge_id);
      body.append("poses", JSON.stringify(challenge.poses));
      frames.forEach((frame, index) => body.append("frames", frame, `${challenge.poses[index]}.jpg`));

      const response = await fetch("/api/face/verify", { method: "POST", body });
      const result = await response.json().catch(() => ({})) as { error?: string; email?: string; tokenHash?: string };
      if (!response.ok || !result.tokenHash) throw new Error(result.error || "Face verification could not be completed.");

      const { error: authError } = await createClient().auth.verifyOtp({ token_hash: result.tokenHash, type: "magiclink" });
      if (authError) throw new Error("Face matched, but Supabase could not create the sign-in session. Use email and password.");
      stopCamera();
      onAuthenticated();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Face verification could not be completed.");
      stopCamera();
      setChallenge(null);
      setFrames([]);
    } finally {
      setBusy(false);
    }
  }

  const currentPose = challenge?.poses[frames.length];

  return (
    <div className="space-y-4">
      <label className="block"><span className="mb-2 block text-xs font-semibold tracking-wide text-slate-300">ACCOUNT EMAIL</span><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.045] px-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/60 focus:ring-4 focus:ring-cyan-400/10" /></label>

      {!cameraReady ? (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-black/15 p-4">
          <div className="flex items-start gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><ScanFace size={18} /></span><p className="text-xs leading-5 text-slate-300">We’ll check your enrolled face with a short, random head-movement challenge before signing you in.</p></div>
          <button type="button" onClick={() => void startCheck()} disabled={starting} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/30 bg-gradient-to-r from-[#2864E8] to-[#2455D8] text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60">{starting ? <><LoaderCircle size={16} className="animate-spin" /> Starting camera…</> : <><Video size={16} /> Continue with face verification</>}</button>
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-black/15 p-3.5">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-[#071322]">
            <video ref={videoRef} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" />
            {challenge && currentPose && <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#071322]/85 px-3 py-2.5 text-white backdrop-blur"><div className="min-w-0"><p className="text-xs font-semibold">{poseLabels[currentPose] || currentPose}</p><p className="mt-0.5 text-[10px] text-blue-100/70">Follow each prompt, then capture your frame.</p></div><span className="shrink-0 font-mono text-[10px] text-blue-200">{Math.min(frames.length + 1, challenge.poses.length)} / {challenge.poses.length}</span></div>}
          </div>
          <div className="flex flex-wrap gap-2">
            {challenge && frames.length < challenge.poses.length && <button type="button" onClick={() => void capturePose()} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white transition hover:bg-blue-500"><ScanFace size={15} /> Capture {poseLabels[currentPose || ""] || "pose"}</button>}
            {challenge && frames.length === challenge.poses.length && <button type="button" onClick={() => void verifyFace()} disabled={busy} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60">{busy ? <><LoaderCircle size={15} className="animate-spin" /> Verifying…</> : <><Check size={15} /> Verify and sign in</>}</button>}
            <button type="button" onClick={restart} disabled={busy} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 px-3 text-xs font-medium text-slate-300 transition hover:bg-white/[0.06]"><RotateCcw size={14} /> Restart</button>
          </div>
        </div>
      )}

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-xs leading-5 text-rose-200"><AlertCircle size={15} className="mt-0.5 shrink-0" />{error}</p>}
      <button type="button" onClick={() => { restart(); onUsePassword(); }} className="w-full py-2 text-center text-xs font-semibold text-cyan-300 transition hover:text-cyan-100">Use email and password instead</button>
    </div>
  );
}
