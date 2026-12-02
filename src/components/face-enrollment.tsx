"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, CheckCircle2, LoaderCircle, RotateCcw, ScanFace, ShieldCheck, Video, VideoOff } from "lucide-react";

const poses = [
  { key: "forward", label: "Looking forward", hint: "Face the camera and keep your head level." },
  { key: "left", label: "Looking left", hint: "Turn your face slightly to your left." },
  { key: "right", label: "Looking right", hint: "Turn your face slightly to your right." },
  { key: "up", label: "Looking up", hint: "Tilt your face slightly upward." },
  { key: "down", label: "Looking down", hint: "Tilt your face slightly downward." },
] as const;

type PoseKey = (typeof poses)[number]["key"];
type Props = { enrolledAt: string | null; onEnrolled: (createdAt: string) => void };

export default function FaceEnrollment({ enrolledAt, onEnrolled }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [frames, setFrames] = useState<Record<PoseKey, Blob | null>>({ forward: null, left: null, right: null, up: null, down: null });
  const [poseIndex, setPoseIndex] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current;
  }, [cameraReady]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function startCamera() {
    setError("");
    setSuccess("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is unavailable. Use a modern browser on localhost or HTTPS.");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      setCameraReady(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start the camera.");
    }
  }

  async function capturePose() {
    const video = videoRef.current;
    const pose = poses[poseIndex];
    if (!video || !pose || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      setError("Wait for the camera preview to become clear, then capture again.");
      return;
    }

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
      setError("The camera frame could not be encoded. Please try again.");
      return;
    }

    setError("");
    setSuccess("");
    setFrames((current) => ({ ...current, [pose.key]: blob }));
    setPoseIndex((current) => Math.min(current + 1, poses.length - 1));
  }

  function resetCapture() {
    setFrames({ forward: null, left: null, right: null, up: null, down: null });
    setPoseIndex(0);
    setError("");
    setSuccess("");
  }

  async function submitEnrollment() {
    if (!poses.every((pose) => frames[pose.key])) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const body = new FormData();
      body.append("poses", JSON.stringify(poses.map((pose) => pose.key)));
      poses.forEach((pose) => body.append("frames", frames[pose.key] as Blob, `${pose.key}.jpg`));

      const response = await fetch("/api/face/enroll", { method: "POST", body });
      const result = await response.json().catch(() => ({})) as { error?: string; detail?: string; message?: string };
      if (!response.ok) throw new Error(result.detail || result.error || "Face enrollment failed. Please try the captures again.");

      const createdAt = new Date().toISOString();
      onEnrolled(createdAt);
      setSuccess(result.message || "Your face profile was enrolled successfully.");
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraReady(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Face enrollment failed.");
    } finally {
      setBusy(false);
    }
  }

  const completeCount = poses.filter((pose) => frames[pose.key]).length;
  const currentPose = poses[poseIndex];

  return (
    <section className="mx-auto max-w-[1080px] space-y-5">
      <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-gradient-to-r from-[#0c1b2d] to-[#163864] px-6 py-7 text-white sm:px-8">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.17em] text-blue-200"><ScanFace size={15} /> Identity verification</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">Enroll your face profile</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/75">Capture five guided angles in good light. The camera requests 720p or better; DeepFace creates a normalized embedding for each pose and saves those vectors to your account.</p>
        </div>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,.9fr)]">
          <div className="space-y-4">
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#071322]">
              {cameraReady ? (
                <video ref={videoRef} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-blue-100">
                  <span className="flex size-14 items-center justify-center rounded-2xl border border-blue-200/15 bg-blue-200/10"><VideoOff size={24} /></span>
                  <p className="mt-4 text-sm font-semibold">Camera preview</p>
                  <p className="mt-1 text-xs text-blue-100/60">Allow camera access to begin. Use bright, even light and keep your face centered.</p>
                </div>
              )}
              {cameraReady && currentPose && <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#071322]/80 px-3.5 py-3 text-white backdrop-blur"><div className="min-w-0"><p className="text-xs font-semibold">{currentPose.label}</p><p className="mt-0.5 truncate text-[10px] text-blue-100/70">{currentPose.hint}</p></div><span className="shrink-0 font-mono text-[10px] text-blue-200">{Math.min(poseIndex + 1, poses.length)} / 5</span></div>}
            </div>

            <div className="flex flex-wrap gap-2">
              {!cameraReady ? (
                <button type="button" onClick={() => void startCamera()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white transition hover:bg-blue-800"><Video size={15} /> Start camera</button>
              ) : (
                <>
                  <button type="button" onClick={() => void capturePose()} disabled={busy || completeCount === poses.length} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"><ScanFace size={15} /> Capture {currentPose?.label.toLowerCase()}</button>
                  <button type="button" onClick={resetCapture} disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"><RotateCcw size={14} /> Start over</button>
                </>
              )}
              <button type="button" onClick={resetCapture} disabled={busy || completeCount === 0} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"><RotateCcw size={14} /> Retake poses</button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">
              <div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-slate-900">Pose checklist</p><p className="mt-1 text-xs text-slate-500">Keep your face centered and unobstructed.</p></div><span className="rounded-full bg-blue-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-blue-700">{completeCount}/5</span></div>
              <ol className="mt-4 space-y-2">
                {poses.map((pose, index) => {
                  const captured = Boolean(frames[pose.key]);
                  const active = cameraReady && index === poseIndex && completeCount < poses.length;
                  return <li key={pose.key} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${active ? "border-blue-200 bg-blue-50/70" : "border-slate-100 bg-slate-50/70"}`}>
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${captured ? "bg-emerald-100 text-emerald-700" : active ? "bg-blue-100 text-blue-700" : "bg-white text-slate-400"}`}>{captured ? <Check size={14} /> : `0${index + 1}`}</span>
                    <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-800">{pose.label}</span><span className="mt-0.5 block truncate text-[10px] text-slate-500">{pose.hint}</span></span>
                    {captured && <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />}
                  </li>;
                })}
              </ol>
              {completeCount === poses.length && <button type="button" onClick={() => void submitEnrollment()} disabled={busy} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">{busy ? <><LoaderCircle size={15} className="animate-spin" /> Checking poses and saving…</> : <><ShieldCheck size={15} /> Verify and save face profile</>}</button>}
            </div>

            {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-800"><AlertCircle size={15} className="mt-0.5 shrink-0" />{error}</p>}
            {success && <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs leading-5 text-emerald-800"><CheckCircle2 size={15} className="mt-0.5 shrink-0" />{success}</p>}
            {enrolledAt && !success && <p className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-3 text-xs leading-5 text-emerald-800">A face profile is already enrolled. Completing this flow replaces its saved embedding.</p>}
            <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-5 text-slate-500">The captured images are processed for enrollment and are not stored. Only the generated embedding vector is saved. Pose checks confirm orientation; they are not liveness or anti-spoofing checks.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
