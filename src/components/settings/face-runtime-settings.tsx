"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, Save, ShieldCheck, SlidersHorizontal } from "lucide-react";
import FaceModelBenchmark from "@/components/settings/face-model-benchmark";

type EmbeddingModel = "Facenet512" | "ArcFace";
type DetectorBackend = "ensemble" | "retinaface" | "mediapipe" | "opencv";
type NumericSettingKey = Exclude<keyof FaceSettings, "id" | "recognition_detector_backend" | "embedding_models" | "updated_at" | "updated_by">;

type FaceSettings = {
  id: boolean;
  recognition_detector_backend: DetectorBackend;
  recognition_min_face_confidence: number;
  quality_good_min: number;
  quality_fair_min: number;
  landmark_detection_confidence: number;
  blink_min_open_ratio: number;
  blink_open_ratio_multiplier: number;
  blink_closed_ratio_multiplier: number;
  forward_yaw_tolerance: number;
  forward_pitch_tolerance: number;
  side_yaw_min: number;
  vertical_pitch_min: number;
  embedding_models: EmbeddingModel[];
  facenet512_threshold: number;
  arcface_threshold: number;
  updated_at: string;
  updated_by: string | null;
};

const modelOptions: { id: EmbeddingModel; title: string; description: string }[] = [
  { id: "Facenet512", title: "FaceNet512", description: "512-dimension face embedding" },
  { id: "ArcFace", title: "ArcFace", description: "512-dimension face embedding" },
];

const fieldClass = "mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-950";

export default function FaceRuntimeSettings() {
  const [settings, setSettings] = useState<FaceSettings | null>(null);
  const [savedSettings, setSavedSettings] = useState<FaceSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccess("");
    setAccessDenied(false);
    try {
      const response = await fetch("/api/admin/face-settings", { cache: "no-store" });
      const body = await response.json() as { settings?: FaceSettings; error?: string };
      if (response.status === 403) {
        setAccessDenied(true);
        return;
      }
      if (!response.ok || !body.settings) throw new Error(body.error || "Could not load face settings.");
      setSettings(body.settings);
      setSavedSettings(body.settings);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load face settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  function update<K extends keyof FaceSettings>(key: K, value: FaceSettings[K]) {
    setSettings((current) => current ? { ...current, [key]: value } : current);
    setError("");
    setSuccess("");
  }

  function updateNumber(key: NumericSettingKey, value: string) {
    const number = Number(value);
    if (Number.isFinite(number)) update(key, number);
  }

  function toggleModel(model: EmbeddingModel) {
    if (!settings) return;
    const enabled = settings.embedding_models.includes(model);
    if (enabled && settings.embedding_models.length === 1) {
      setError("Keep at least one face model enabled.");
      return;
    }
    const nextModels = enabled
      ? settings.embedding_models.filter((item) => item !== model)
      : modelOptions.map((item) => item.id).filter((item) => settings.embedding_models.includes(item) || item === model);
    update("embedding_models", nextModels);
  }

  async function saveSettings() {
    if (!settings) return;
    const modelSelectionChanged = savedSettings?.embedding_models.join(",") !== settings.embedding_models.join(",");
    if (modelSelectionChanged && !window.confirm("Changing the active embedding models means existing face profiles must be enrolled again before face sign-in can use the new model set. Save this change?")) return;

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/admin/face-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
        cache: "no-store",
      });
      const body = await response.json() as { settings?: FaceSettings; message?: string; error?: string };
      if (!response.ok || !body.settings) throw new Error(body.error || "Could not save face settings.");
      setSettings(body.settings);
      setSavedSettings(body.settings);
      setSuccess(body.message || "Face settings saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save face settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div role="status" className="flex min-h-60 items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"><LoaderCircle size={17} className="animate-spin" />Loading settings…</div>;

  if (accessDenied) return (
    <section className="mx-auto max-w-4xl rounded-3xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900 dark:bg-amber-950/30 sm:p-8">
      <div className="flex items-start gap-3"><ShieldCheck size={20} className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-300" /><div><h2 className="font-semibold text-amber-950 dark:text-amber-100">Administrator access required</h2><p className="mt-1 text-sm leading-6 text-amber-900/80 dark:text-amber-100/80">These settings affect face analysis and sign-in for the whole workspace. Ask an administrator to manage them.</p></div></div>
    </section>
  );

  if (!settings) return (
    <section className="mx-auto max-w-4xl rounded-3xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-900 dark:bg-rose-950/30 sm:p-8">
      <p role="alert" className="flex items-start gap-2 text-sm text-rose-800 dark:text-rose-200"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error || "Settings could not be loaded."}</p>
      <button type="button" onClick={() => void loadSettings()} className="mt-4 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Try again</button>
    </section>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">Workspace controls</p><h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">Face model settings</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">Configure the recognition detector, face enrollment checks, and the matching rules used by face sign-in.</p></div>
        <button type="button" onClick={() => void saveSettings()} disabled={saving} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}{saving ? "Saving settings…" : "Save settings"}</button>
      </header>

      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100"><SlidersHorizontal size={18} className="mt-0.5 shrink-0 text-blue-700 dark:text-blue-300" /><p>Settings apply to the whole workspace. Email-and-password sign-in does not use face models. The Recognition, Face enrollment, and Face login sections below control their own page behavior. Enrollment and face login must share the same embedding models so stored profiles can be compared correctly.</p></div>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-7">
        <div><h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Recognition page</h2><p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">Choose the face detector and set detection-confidence and capture-quality thresholds. Age and expression use DeepFace’s built-in analysis models; this page does not compare identities.</p></div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">Face detector model
            <select value={settings.recognition_detector_backend} onChange={(event) => update("recognition_detector_backend", event.target.value as DetectorBackend)} className={fieldClass}>
              <option value="ensemble">Ensemble (RetinaFace + MediaPipe + OpenCV)</option><option value="retinaface">RetinaFace</option><option value="mediapipe">MediaPipe</option><option value="opencv">OpenCV</option>
            </select>
          </label>
          <NumberField label="Minimum detector confidence" helper="0 disables confidence filtering; larger values discard weaker detections." value={settings.recognition_min_face_confidence} min={0} max={1} step={0.05} onChange={(value) => updateNumber("recognition_min_face_confidence", value)} />
          <NumberField label="Good capture-quality score from" helper="Scores at or above this value are labeled Good." value={settings.quality_good_min} min={1} max={100} step={1} onChange={(value) => updateNumber("quality_good_min", value)} />
          <NumberField label="Fair capture-quality score from" helper="Scores below Fair are labeled Poor. Must stay below Good." value={settings.quality_fair_min} min={0} max={99} step={1} onChange={(value) => updateNumber("quality_fair_min", value)} />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-7">
        <div><h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Face enrollment and signup</h2><p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">Choose which embedding models create a user’s face template and adjust enrollment capture checks. These models are also used by Face login to compare against the saved template.</p></div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {modelOptions.map((model) => {
            const checked = settings.embedding_models.includes(model.id);
            return <div key={model.id} className={`rounded-2xl border p-4 transition ${checked ? "border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/25" : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60"}`}>
              <label className="flex items-start gap-3"><input type="checkbox" checked={checked} onChange={() => toggleModel(model.id)} className="mt-0.5 size-4 accent-blue-700" /><span><span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{model.title}</span><span className="mt-0.5 block text-[11px] text-slate-600 dark:text-slate-300">{model.description}</span></span></label>
            </div>;
          })}
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <NumberField label="Landmark detection confidence" helper="Used by MediaPipe FaceMesh in pose and blink checks." value={settings.landmark_detection_confidence} min={0} max={1} step={0.05} onChange={(value) => updateNumber("landmark_detection_confidence", value)} />
          <NumberField label="Forward yaw tolerance" helper="Enrollment forward-pose tolerance relative to the captured reference pose." value={settings.forward_yaw_tolerance} min={0.001} max={0.5} step={0.005} onChange={(value) => updateNumber("forward_yaw_tolerance", value)} />
          <NumberField label="Forward pitch tolerance" helper="Enrollment forward-pose tolerance relative to the captured reference pose." value={settings.forward_pitch_tolerance} min={0.001} max={0.5} step={0.005} onChange={(value) => updateNumber("forward_pitch_tolerance", value)} />
          <NumberField label="Side-turn yaw minimum" helper="Minimum yaw change required for left/right enrollment poses." value={settings.side_yaw_min} min={0.001} max={0.5} step={0.005} onChange={(value) => updateNumber("side_yaw_min", value)} />
          <NumberField label="Up/down pitch minimum" helper="Minimum pitch change required for up/down enrollment poses." value={settings.vertical_pitch_min} min={0.001} max={0.5} step={0.005} onChange={(value) => updateNumber("vertical_pitch_min", value)} />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-7">
        <div><h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Face login</h2><p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">Face login uses the embedding models selected in Face enrollment and signup. Set the maximum accepted distance for each model and the blink challenge thresholds here.</p></div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {modelOptions.map((model) => {
            const enabled = settings.embedding_models.includes(model.id);
            const thresholdKey = model.id === "Facenet512" ? "facenet512_threshold" : "arcface_threshold";
            return <div key={model.id} className={`rounded-2xl border p-4 ${enabled ? "border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/25" : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60"}`}>
              <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{model.title}</span><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${enabled ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}>{enabled ? "Active for enrollment and login" : "Not active"}</span></div>
              <div className="mt-4"><NumberField label="Maximum accepted embedding distance (0–1.5)" helper="Used only when this model is active. Lower is stricter; this value is not a percentage." value={settings[thresholdKey]} min={0.001} max={1.5} step={0.01} disabled={!enabled} onChange={(value) => updateNumber(thresholdKey, value)} /></div>
            </div>;
          })}
        </div>
        <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Login blink-check thresholds</h3>
          <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">These values control the basic eye movement challenge before an identity match. A blink alone is not proof of identity.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <NumberField label="Minimum open-eye ratio" helper="Rejects a sequence if the open-eye baseline is smaller than this value." value={settings.blink_min_open_ratio} min={0.001} max={1} step={0.005} onChange={(value) => updateNumber("blink_min_open_ratio", value)} />
            <NumberField label="Open-eye multiplier" helper="Eye ratio must return to at least this share of baseline." value={settings.blink_open_ratio_multiplier} min={0.001} max={1} step={0.01} onChange={(value) => updateNumber("blink_open_ratio_multiplier", value)} />
            <NumberField label="Closed-eye multiplier" helper="Eye ratio must fall to this share or less to count as closed; keep it below Open-eye." value={settings.blink_closed_ratio_multiplier} min={0.001} max={1} step={0.01} onChange={(value) => updateNumber("blink_closed_ratio_multiplier", value)} />
          </div>
        </div>
      </section>

      <FaceModelBenchmark />

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
      {success && <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"><CheckCircle2 size={16} className="mt-0.5 shrink-0" />{success}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-[11px] text-slate-500 dark:border-slate-700 dark:text-slate-400"><p>Changes are applied by the Python service within about 10 seconds.</p>{settings.updated_at && <p>Last saved: {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(settings.updated_at))}</p>}</div>
    </div>
  );
}

function NumberField({ label, helper, value, min, max, step, disabled = false, onChange }: { label: string; helper: string; value: number; min: number; max: number; step: number; disabled?: boolean; onChange: (value: string) => void }) {
  return <label className={`block text-xs font-semibold text-slate-700 dark:text-slate-200 ${disabled ? "opacity-50" : ""}`}>{label}
    <input type="number" value={value} min={min} max={max} step={step} disabled={disabled} onChange={(event) => onChange(event.target.value)} className={fieldClass} />
    <span className="mt-1.5 block text-[10px] font-normal leading-4 text-slate-500 dark:text-slate-400">{helper}</span>
  </label>;
}
