"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock3,
  History as HistoryIcon,
  ImagePlus,
  LoaderCircle,
  ScanFace,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ConfirmDeleteDialog } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";

type FaceQuality = {
  score: number;
  label: "good" | "fair" | "poor";
  sharpness: number;
  brightness: number;
  face_area_percent: number;
};

type SkinToneColor = {
  name: string;
  hex: string;
};

type JewelleryRecommendation = {
  metals: string[];
  styles: string[];
  gemstones: string[];
  note?: string;
};

type SkinTone = {
  label: string;
  sample_hex: string | null;
  lightness: number | null;
  confidence: "low" | "approximate";
  suitable_colors: SkinToneColor[];
  jewellery?: JewelleryRecommendation | null;
  note?: string;
};

type FaceResult = {
  face_index: number;
  age: number | null;
  gender_estimate?: "Male" | "Female" | "Uncertain";
  gender_confidence?: number | null;
  dominant_emotion: string;
  emotions: Record<string, number>;
  bounding_box: { x: number; y: number; width: number; height: number };
  face_confidence: number | null;
  face_quality?: FaceQuality;
  skin_tone?: SkinTone;
};

type LivenessCheck = {
  status: "passed" | "failed" | "not_checked";
  message: string;
};

type EmotionResult = {
  success: boolean;
  face_count: number;
  faces: FaceResult[];
  liveness_check?: LivenessCheck;
};

type HistoryRow = {
  id: string;
  user_id: string;
  result_text: string;
  face_count: number;
  result_data: EmotionResult;
  created_at: string;
};

type PageTab = "analysis" | "history";

const LIVENESS_FRAME_COUNT = 24;
const emotions = [
  { key: "happy", label: "Happy", emoji: "😊", color: "bg-amber-400" },
  { key: "sad", label: "Sad", emoji: "😢", color: "bg-blue-400" },
  { key: "angry", label: "Angry", emoji: "😠", color: "bg-rose-500" },
  { key: "fear", label: "Fear", emoji: "😨", color: "bg-purple-400" },
  { key: "surprise", label: "Surprise", emoji: "😲", color: "bg-orange-400" },
  { key: "disgust", label: "Disgust", emoji: "🤢", color: "bg-green-500" },
  { key: "neutral", label: "Neutral", emoji: "😐", color: "bg-slate-400" },
];

export default function FaceRecognization() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraCaptureBusy, setCameraCaptureBusy] = useState(false);
  const [capturedFrameCount, setCapturedFrameCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [analysisSeconds, setAnalysisSeconds] = useState(0);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [facePreviews, setFacePreviews] = useState<Record<number, string>>({});
  const [result, setResult] = useState<EmotionResult | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [tab, setTab] = useState<PageTab>("analysis");
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [deletingHistoryId, setDeletingHistoryId] = useState<string | null>(null);
  const [historyDeleteTarget, setHistoryDeleteTarget] = useState<HistoryRow | null>(null);

  useEffect(() => {
    if (!loading) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setAnalysisSeconds(elapsed);
      // Estimated UI progress only: keep below 100% until the API finishes.
      setAnalysisProgress((current) => Math.min(90, Math.max(current, 10 + elapsed * 4)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }
    const url = URL.createObjectURL(selectedImage);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedImage]);

  useEffect(() => {
    if (!cameraReady || !videoRef.current || !streamRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    videoRef.current.play().catch(() => setError("Unable to play camera preview."));
  }, [cameraReady]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (tab !== "history") return;
    let active = true;
    async function loadHistory() {
      setHistoryLoading(true);
      setHistoryError("");
      try {
        const supabase = createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!user) throw new Error("Sign in to view your recognition history.");
        const { data, error: queryError } = await supabase
          .from("recognition_history")
          .select("id,user_id,result_text,face_count,result_data,created_at")
          .order("created_at", { ascending: false })
          .limit(50);
        if (queryError) throw queryError;
        if (active) setHistory((data ?? []) as HistoryRow[]);
      } catch (cause) {
        if (active) setHistoryError(cause instanceof Error ? cause.message : "Could not load recognition history.");
      } finally {
        if (active) setHistoryLoading(false);
      }
    }
    void loadHistory();
    return () => { active = false; };
  }, [tab]);

  async function startCamera() {
    setError("");
    setSuccess("");
    setCapturedFrameCount(0);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is unavailable. Use localhost or HTTPS.");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      setCameraReady(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start camera. Please check camera permissions.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
  }

  function showHistory() {
    if (tab === "history") return;
    setHistoryLoading(true);
    setTab("history");
  }

  function captureFrame(): Promise<Blob> {
    const video = videoRef.current;
    if (!video || !video.videoWidth || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      return Promise.reject(new Error("Camera preview is not ready."));
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return Promise.reject(new Error("Could not capture the camera frame."));
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not encode the camera frame.")), "image/jpeg", 0.88);
    });
  }

  async function captureBlinkSequence() {
    const frames: Blob[] = [];
    for (let index = 0; index < LIVENESS_FRAME_COUNT; index += 1) {
      if (!streamRef.current) throw new Error("The camera closed before the blink check finished.");
      frames.push(await captureFrame());
      setCapturedFrameCount(index + 1);
      if (index < LIVENESS_FRAME_COUNT - 1) await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
    return frames;
  }

  function handleImageChange(file: File | null) {
    if (!file) return;
    setError("");
    setSuccess("");
    setResult(null);
    setFacePreviews({});
    setCapturedFrameCount(0);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be smaller than 10 MB.");
      return;
    }
    setSelectedImage(file);
  }

  async function runAnalysis(image: Blob, filename: string, livenessFrames: Blob[] = []) {
    if (loading) return;
    setAnalysisSeconds(0);
    setAnalysisProgress(10);
    setLoading(true);
    setError("");
    setSuccess("");
    setResult(null);
    setFacePreviews({});
    try {
      const formData = new FormData();
      formData.append("file", image, filename);
      livenessFrames.forEach((frame, index) => formData.append("liveness_frames", frame, `liveness-${index + 1}.jpg`));
      const response = await fetch("/api/face/emotion", { method: "POST", body: formData });
      const data = await response.json() as EmotionResult & {
        error?: string;
        detail?: string | { code?: string; message?: string };
      };
      const apiMessage = typeof data.detail === "string"
        ? data.detail
        : data.detail?.message;
      if (!response.ok) {
        throw new Error(data.error || apiMessage || "Face analysis failed.");
      }
      if (!data.success || !Array.isArray(data.faces) || typeof data.face_count !== "number") {
        throw new Error("The face analysis service returned an invalid result.");
      }

      const nextResult: EmotionResult = {
        ...data,
        liveness_check: data.liveness_check ?? {
          status: "not_checked",
          message: "This image did not include a live-camera blink check.",
        },
      };
      setResult(nextResult);
      setFacePreviews(await cropFacePreviews(image, nextResult.faces));
      setSuccess(`Analysis complete. ${nextResult.faces.length} face${nextResult.faces.length === 1 ? "" : "s"} found.`);
      void saveHistory(nextResult);
      setAnalysisProgress(100);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
    } catch (cause) {
      setAnalysisProgress(0);
      setError(cause instanceof Error ? cause.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }

  async function analyzeCamera() {
    setCameraCaptureBusy(true);
    setCapturedFrameCount(0);
    try {
      setSuccess("Blink slowly once while the camera collects the short live check.");
      const frames = await captureBlinkSequence();
      setCameraCaptureBusy(false);
      await runAnalysis(frames[frames.length - 1], "camera.jpg", frames);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Camera capture failed.");
      setSuccess("");
      setCapturedFrameCount(0);
    } finally {
      setCameraCaptureBusy(false);
    }
  }

  async function analyzeUpload() {
    if (!selectedImage) {
      setError("Upload an image first.");
      return;
    }
    setCapturedFrameCount(0);
    await runAnalysis(selectedImage, selectedImage.name);
  }

  async function saveHistory(analysis: EmotionResult) {
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Your session expired. Sign in again to save this result.");
      const resultText = buildResultText(analysis);
      const { data, error: insertError } = await supabase
        .from("recognition_history")
        .insert({
          user_id: user.id,
          result_text: resultText,
          face_count: analysis.faces.length,
          result_data: analysis,
        })
        .select("id,user_id,result_text,face_count,result_data,created_at")
        .single();
      if (insertError) throw insertError;
      setHistory((current) => [data as HistoryRow, ...current]);
      setHistoryError("");
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : "Analysis finished, but the result could not be saved to history.");
    }
  }

  async function deleteHistoryItem(item: HistoryRow) {
    setDeletingHistoryId(item.id);
    setHistoryError("");
    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase.from("recognition_history").delete().eq("id", item.id);
      if (deleteError) throw deleteError;
      setHistory((current) => current.filter((row) => row.id !== item.id));
      setHistoryDeleteTarget(null);
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : "Could not delete this history item.");
    } finally {
      setDeletingHistoryId(null);
    }
  }

  function removeImage() {
    setSelectedImage(null);
    setResult(null);
    setFacePreviews({});
    setError("");
    setSuccess("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <section className="mx-auto max-w-[1280px] space-y-5">
      <section aria-labelledby="recognition-guide-title" className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-white p-4 dark:border-blue-900/70 dark:from-blue-950/50 dark:to-slate-900 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/70 dark:text-blue-200"><ScanFace size={18} /></span>
          <div>
            <h1 id="recognition-guide-title" className="text-sm font-bold text-slate-900 dark:text-white">What you can do here</h1>
            <p className="mt-1.5 max-w-5xl text-xs leading-5 text-slate-700 dark:text-slate-200">Analyze a live camera capture or upload an image to detect faces. For each face, review its crop, detection confidence, capture quality, estimated age and expression, and facial-presentation estimate. Camera analysis collects 24 frames and checks for a blink; uploaded images do not include this live check. Model estimates may be inaccurate, and facial presentation does not establish a person's gender identity.</p>
          </div>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/50">
          <span className="size-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">DeepFace · Multi-face analysis</span>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-900" role="tablist" aria-label="Recognition views">
          <button type="button" role="tab" aria-selected={tab === "analysis"} onClick={() => setTab("analysis")} className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition ${tab === "analysis" ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}><ScanFace size={14} /> Analyze</button>
          <button type="button" role="tab" aria-selected={tab === "history"} onClick={showHistory} className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition ${tab === "history" ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}><HistoryIcon size={14} /> History</button>
        </div>
      </div>

      {historyError && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"><AlertCircle size={15} className="mt-0.5 shrink-0" />{historyError}</div>}

      {tab === "analysis" ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(340px,.9fr)_minmax(0,1.1fr)]">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-700"><h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100"><Camera size={17} className="text-blue-600 dark:text-blue-400" />Camera and image</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">For the camera check, blink once slowly while the frames are collected.</p></div>
            <div className="space-y-5 p-4 sm:p-5">
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#091729]">
                {cameraReady ? <video ref={videoRef} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" /> : <div className="absolute inset-0 flex flex-col items-center justify-center text-white"><CameraOff size={30} className="text-blue-200" /><p className="mt-3 text-sm">Camera is not connected</p></div>}
              </div>
              {(cameraCaptureBusy || capturedFrameCount > 0) && <div role="status" aria-live="polite" className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/40">
                <div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-emerald-950 dark:text-emerald-100">{cameraCaptureBusy ? "Collecting live camera frames" : loading ? "Frames collected · analyzing" : "Camera capture complete"}</p><span className="shrink-0 font-mono text-xs font-bold tabular-nums text-emerald-800 dark:text-emerald-200">{capturedFrameCount}/{LIVENESS_FRAME_COUNT}</span></div>
                <div role="progressbar" aria-label="Camera frames collected" aria-valuemin={0} aria-valuemax={LIVENESS_FRAME_COUNT} aria-valuenow={capturedFrameCount} className="h-2 overflow-hidden rounded-full bg-emerald-100 dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-500 transition-[width] duration-150 ease-out dark:bg-emerald-400" style={{ width: `${(capturedFrameCount / LIVENESS_FRAME_COUNT) * 100}%` }} /></div>
                <div aria-hidden="true" className="grid grid-cols-12 gap-1">{Array.from({ length: LIVENESS_FRAME_COUNT }, (_, index) => <span key={index} className={`h-1 rounded-full transition-colors ${index < capturedFrameCount ? "bg-emerald-500 dark:bg-emerald-400" : "bg-emerald-100 dark:bg-slate-700"}`} />)}</div>
                <p className="text-[11px] leading-4 text-emerald-900/80 dark:text-emerald-100/80">{cameraCaptureBusy ? "Keep your face in view and blink once slowly while the green line fills." : "The live sequence is ready. The result below will include the basic blink check."}</p>
              </div>}
              <div className="flex flex-wrap gap-2">
                {!cameraReady ? <button type="button" onClick={() => void startCamera()} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800"><Camera size={15} />Start camera</button> : <><button type="button" onClick={() => void analyzeCamera()} disabled={loading || cameraCaptureBusy} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:opacity-50">{loading || cameraCaptureBusy ? <LoaderCircle size={15} className="animate-spin" /> : <Activity size={15} />}{cameraCaptureBusy ? "Collecting frames…" : loading ? "Checking…" : "Analyze and check liveness"}</button><button type="button" onClick={stopCamera} disabled={loading || cameraCaptureBusy} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"><CameraOff size={14} />Stop</button></>}
              </div>
              {loading && <div role="status" aria-live="polite" className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/40">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-emerald-950 dark:text-emerald-100">{analysisProgress >= 100 ? "Analysis complete" : "Analyzing faces…"}</p>
                  <div className="flex items-center gap-3">
                    <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-emerald-800 dark:text-emerald-200">{analysisProgress}%</span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-emerald-700 dark:text-emerald-300">{String(Math.floor(analysisSeconds / 60)).padStart(2, "0")}:{String(analysisSeconds % 60).padStart(2, "0")}</span>
                  </div>
                </div>
                <div role="progressbar" aria-label="Estimated face analysis progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={analysisProgress} className="h-2 overflow-hidden rounded-full bg-emerald-100 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-300 ease-out dark:bg-emerald-400" style={{ width: `${analysisProgress}%` }} />
                </div>
                <p className="text-[11px] leading-4 text-emerald-900/80 dark:text-emerald-100/80">Progress is an estimate while the server processes the image. It reaches 100% when analysis finishes.</p>
              </div>}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
                <label className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100"><ImagePlus size={17} className="text-blue-600 dark:text-blue-400" />Upload an image</label>
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={loading || cameraCaptureBusy} className="mt-3 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:file:bg-blue-950 dark:file:text-blue-200" onChange={(event) => handleImageChange(event.target.files?.[0] ?? null)} />
                {imagePreview && <div className="mt-4 space-y-3"><img src={imagePreview} alt="Selected analysis image" className="max-h-[260px] w-full rounded-xl bg-slate-100 object-contain dark:bg-slate-950" /><div className="flex gap-2"><button type="button" onClick={() => void analyzeUpload()} disabled={loading || cameraCaptureBusy} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:opacity-50">{loading || cameraCaptureBusy ? <LoaderCircle size={15} className="animate-spin" /> : <ScanFace size={15} />}{loading || cameraCaptureBusy ? "Analyzing…" : "Analyze image"}</button><button type="button" onClick={removeImage} disabled={loading || cameraCaptureBusy} className="inline-flex size-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Remove image"><X size={16} /></button></div></div>}
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Analysis results</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Each detected face is shown with its own crop and capture checks.</p></div>{result && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{result.faces.length} {result.faces.length === 1 ? "face" : "faces"}</span>}</div>
            {!result ? <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl bg-slate-50 text-center dark:bg-slate-800"><ScanFace size={32} className="text-blue-600 dark:text-blue-300" /><p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">No analysis yet</p><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Capture a frame or upload an image to begin.</p></div> : result.faces.length === 0 ? <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">No faces were detected.</p> : <div className="space-y-4">
              <LivenessSummary check={result.liveness_check} />
              {result.faces.map((face) => <FaceResultCard key={face.face_index} face={face} preview={facePreviews[face.face_index]} />)}
            </div>}
          </section>
        </div>
      ) : (
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-700 sm:px-6"><div><h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Your recognition history</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Text summaries and analysis details saved to your account. Source images are not stored here.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">Latest 50</span></div>
          {historyLoading ? <div role="status" aria-label="Loading recognition history" aria-busy="true" className="divide-y divide-slate-100 dark:divide-slate-700"><span className="sr-only">Loading recognition history…</span>{Array.from({ length: 4 }, (_, index) => <div key={index} className="flex items-start gap-4 px-5 py-5 sm:px-6"><Skeleton className="mt-0.5 size-10 shrink-0 rounded-xl" /><div className="min-w-0 flex-1 space-y-3"><div className="flex flex-wrap items-center gap-3"><Skeleton className="h-4 w-28" /><Skeleton className="h-3 w-36" /></div><Skeleton className="h-3.5 w-full" /><Skeleton className="h-3.5 w-[82%]" /></div><Skeleton className="size-9 shrink-0 rounded-xl" /></div>)}</div> : history.length ? <ul className="divide-y divide-slate-100 dark:divide-slate-700">{history.map((item) => <li key={item.id} className="flex items-start gap-4 px-5 py-5 sm:px-6"><span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><HistoryIcon size={18} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.face_count} {item.face_count === 1 ? "face" : "faces"} analyzed</p><span className="text-[11px] text-slate-500 dark:text-slate-400">{formatHistoryDate(item.created_at)}</span></div><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600 dark:text-slate-300">{item.result_text}</p></div><button type="button" onClick={() => setHistoryDeleteTarget(item)} disabled={deletingHistoryId === item.id} aria-label="Delete recognition history item" title="Delete history item" className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-300">{deletingHistoryId === item.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={16} />}</button></li>)}</ul> : <div className="flex min-h-[240px] flex-col items-center justify-center px-6 text-center"><HistoryIcon size={30} className="text-blue-500" /><h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">No recognition history yet</h3><p className="mt-1 max-w-sm text-xs leading-5 text-slate-600 dark:text-slate-300">Completed analyses will be saved here so you can review or remove them later.</p><button type="button" onClick={() => setTab("analysis")} className="mt-4 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800">Start an analysis</button></div>}
        </section>
      )}

      {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"><AlertCircle size={16} className="shrink-0" />{error}</div>}
      {success && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"><CheckCircle2 size={16} className="shrink-0" />{success}</div>}
      <div className="flex items-start gap-2 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/70 dark:bg-blue-950/30"><Sparkles size={16} className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-300" /><p className="text-xs leading-5 text-slate-700 dark:text-slate-200">Face quality describes image sharpness, lighting, and face size. A blink challenge is only a basic camera signal and does not prove a person’s identity or defeat every spoof. Age and expression values are model estimates and may be wrong.</p></div>
      {historyDeleteTarget && <ConfirmDeleteDialog title="Delete recognition result?" message={<>This saved analysis from {formatHistoryDate(historyDeleteTarget.created_at)} will be permanently removed from your recognition history.</>} busy={deletingHistoryId === historyDeleteTarget.id} onClose={() => setHistoryDeleteTarget(null)} onConfirm={() => void deleteHistoryItem(historyDeleteTarget)} />}
    </section>
  );
}

function FaceResultCard({ face, preview }: { face: FaceResult; preview?: string }) {
  const dominant = emotions.find((item) => item.key === face.dominant_emotion.toLowerCase());
  const quality = face.face_quality;
  const qualityColor = quality?.label === "good"
    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
    : quality?.label === "fair"
      ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
      : "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200";

  return (
    <article className="space-y-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-700 dark:bg-slate-950/40">
      <div className="flex items-center gap-3">
        {preview ? <img src={preview} alt={`Face ${face.face_index + 1} crop`} className="size-16 rounded-xl border border-slate-200 bg-slate-100 object-cover dark:border-slate-700 dark:bg-slate-800" /> : <span className="flex size-16 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300"><ScanFace size={23} /></span>}
        <div className="min-w-0 flex-1"><h3 className="font-bold text-slate-900 dark:text-slate-100">Face {face.face_index + 1}</h3><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{face.face_confidence == null ? "Detection confidence unavailable" : `${(face.face_confidence * 100).toFixed(1)}% detection confidence`}</p></div>
        {quality && <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${qualityColor}`}>Quality · {quality.label}</span>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/60"><p className="text-xs font-medium text-slate-600 dark:text-slate-300">Capture quality</p><p className="mt-1 text-lg font-bold text-blue-800 dark:text-blue-200">{quality ? `${quality.score}/100` : "Unavailable"}</p>{quality && <p className="mt-1 text-[10px] leading-4 text-slate-600 dark:text-slate-300">Sharpness {quality.sharpness.toFixed(0)} · light {quality.brightness.toFixed(0)}/255 · face {quality.face_area_percent.toFixed(1)}% of image</p>}</div>
        <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40"><p className="text-xs font-medium text-slate-600 dark:text-slate-300">Age and emotion estimates</p><p className="mt-1 font-bold text-amber-900 dark:text-amber-200">Age {face.age ?? "unavailable"} · {dominant?.emoji ?? "🙂"} {face.dominant_emotion}</p><p className="mt-1 text-[10px] text-slate-600 dark:text-slate-300">These estimates may be inaccurate.</p></div>
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/40"><p className="text-xs font-medium text-slate-600 dark:text-slate-300">Facial presentation estimate</p><p className="mt-1 text-lg font-bold text-indigo-900 dark:text-indigo-200">{face.gender_estimate ?? "Unavailable"}</p><p className="mt-1 text-[10px] leading-4 text-slate-600 dark:text-slate-300">{face.gender_confidence == null ? "Confidence unavailable" : `Model score ${face.gender_confidence.toFixed(1)}%`}. This is an appearance-based model estimate, not a person's gender identity.</p></div>
      </div>

      {face.skin_tone && <section className="rounded-xl border border-violet-100 bg-violet-50/70 p-3.5 dark:border-violet-900/60 dark:bg-violet-950/30">
        <div className="flex items-center justify-between gap-3">
          <div><h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">Skin shade estimate</h4><p className="mt-1 text-sm font-semibold text-violet-900 dark:text-violet-200">{face.skin_tone.label}</p></div>
          {face.skin_tone.sample_hex && <div className="flex items-center gap-2"><span className="size-9 rounded-lg border border-black/10 shadow-sm" style={{ backgroundColor: face.skin_tone.sample_hex }} /><span className="font-mono text-[11px] text-slate-700 dark:text-slate-200">{face.skin_tone.sample_hex}</span></div>}
        </div>
        <p className="mt-2 text-[10px] text-slate-600 dark:text-slate-300">Confidence: {face.skin_tone.confidence}. {face.skin_tone.note ?? "Approximate image-based estimate."}</p>
        {face.skin_tone.suitable_colors.length > 0 ? <div className="mt-3"><p className="mb-2 text-[11px] font-semibold text-slate-800 dark:text-slate-200">Suggested clothing colors</p><div className="flex flex-wrap gap-2">{face.skin_tone.suitable_colors.map((color) => <div key={`${color.name}-${color.hex}`} title={`${color.name} ${color.hex}`} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"><span className="size-4 rounded-full border border-black/10" style={{ backgroundColor: color.hex }} /><span className="text-[10px] font-medium text-slate-700 dark:text-slate-200">{color.name}</span></div>)}</div></div> : <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">No color suggestions are available for this face.</p>}
        {face.skin_tone.jewellery && <div className="mt-4 border-t border-violet-200 pt-3 dark:border-violet-800"><h4 className="mb-2 flex items-center gap-2 text-[11px] font-bold text-slate-900 dark:text-slate-100"><span aria-hidden="true">💎</span> Jewellery recommendations</h4><div className="space-y-2"><div><p className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">Metals to try</p><div className="mt-1 flex flex-wrap gap-1.5">{face.skin_tone.jewellery.metals.map((metal) => <span key={metal} className="rounded-full border border-amber-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">{metal}</span>)}</div></div><div><p className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">Jewellery styles</p><p className="mt-1 text-[10px] leading-5 text-slate-700 dark:text-slate-300">{face.skin_tone.jewellery.styles.join(" · ")}</p></div><div><p className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">Gemstone colors</p><p className="mt-1 text-[10px] leading-5 text-slate-700 dark:text-slate-300">{face.skin_tone.jewellery.gemstones.join(" · ")}</p></div></div><p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">{face.skin_tone.jewellery.note} {"Try on different metals—personal taste and undertone matter too."}</p></div>}
      </section>}

      <div><h4 className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">Expression model scores</h4><div className="space-y-2.5">{emotions.map((emotion) => { const score = face.emotions[emotion.key] ?? 0; return <div key={emotion.key}><div className="mb-1 flex justify-between text-[11px] text-slate-700 dark:text-slate-200"><span>{emotion.emoji} {emotion.label}</span><span className="font-semibold">{score.toFixed(2)}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full rounded-full ${emotion.color}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} /></div></div>; })}</div></div>

      <details className="rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-slate-800/80"><summary className="cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-100">Detection details</summary><p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">Position: X {face.bounding_box.x}, Y {face.bounding_box.y} · Size: {face.bounding_box.width} × {face.bounding_box.height} pixels</p></details>
    </article>
  );
}

function LivenessSummary({ check }: { check?: LivenessCheck }) {
  const current = check ?? { status: "not_checked" as const, message: "This image did not include a live-camera blink check." };
  const passed = current.status === "passed";
  const failed = current.status === "failed";
  const Icon = passed ? ShieldCheck : failed ? ShieldAlert : Clock3;
  const colors = passed
    ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
    : failed
      ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
      : "border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200";
  return <div className={`flex items-start gap-3 rounded-xl border p-3.5 ${colors}`}><Icon size={17} className="mt-0.5 shrink-0" /><div><p className="text-xs font-bold">{passed ? "Blink challenge detected" : failed ? "Blink challenge not detected" : "Liveness not checked"}</p><p className="mt-1 text-[11px] leading-5 opacity-90">{current.message}</p></div></div>;
}

async function cropFacePreviews(image: Blob, faces: FaceResult[]) {
  const previews: Record<number, string> = {};
  if (!faces.length || typeof createImageBitmap === "undefined") return previews;
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(image);
    for (const face of faces) {
      const box = face.bounding_box;
      const paddingX = Math.round(box.width * 0.18);
      const paddingY = Math.round(box.height * 0.18);
      const left = Math.max(0, box.x - paddingX);
      const top = Math.max(0, box.y - paddingY);
      const right = Math.min(bitmap.width, box.x + box.width + paddingX);
      const bottom = Math.min(bitmap.height, box.y + box.height + paddingY);
      const width = right - left;
      const height = bottom - top;
      if (width <= 0 || height <= 0) continue;
      const scale = Math.min(1, 320 / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.drawImage(bitmap, left, top, width, height, 0, 0, canvas.width, canvas.height);
      previews[face.face_index] = canvas.toDataURL("image/jpeg", 0.86);
    }
  } catch {
    return previews;
  } finally {
    bitmap?.close();
  }
  return previews;
}

function buildResultText(result: EmotionResult) {
  const faceSummaries = result.faces.map((face) => {
    const quality = face.face_quality ? `${face.face_quality.label} quality (${face.face_quality.score}/100)` : "quality unavailable";
    const age = face.age == null ? "age unavailable" : `estimated age ${face.age}`;
    const presentation = `facial presentation estimate ${face.gender_estimate ?? "unavailable"}`;
    const skin = face.skin_tone ? `skin shade estimate ${face.skin_tone.label}${face.skin_tone.sample_hex ? ` (${face.skin_tone.sample_hex})` : ""}` : "skin shade unavailable";
    const colors = face.skin_tone?.suitable_colors?.length ? `suggested colors ${face.skin_tone.suitable_colors.map((color) => color.name).join(", ")}` : "no suggested colors";
    const jewellery = face.skin_tone?.jewellery ? `jewellery ideas: ${face.skin_tone.jewellery.metals.join(", ")}; styles ${face.skin_tone.jewellery.styles.join(", ")}; gemstones ${face.skin_tone.jewellery.gemstones.join(", ")}` : "jewellery suggestions unavailable";
    return `Face ${face.face_index + 1}: ${quality}; ${age}; ${presentation}; expression estimate ${face.dominant_emotion}; ${skin}; ${colors}; ${jewellery}.`;
  });
  const liveness = result.liveness_check
    ? `Blink challenge: ${result.liveness_check.status.replaceAll("_", " ")}. ${result.liveness_check.message}`
    : "Blink challenge was not checked.";
  return [`Detected ${result.faces.length} face${result.faces.length === 1 ? "" : "s"}.`, ...faceSummaries, liveness].join(" ");
}

function formatHistoryDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}
