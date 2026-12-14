"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, AlertCircle, CheckCircle2, Clock3, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type BenchmarkPage = "recognition" | "identity";
type RecognitionMetric = {
  model: string;
  sample_count: number;
  face_count_accuracy_pct: number;
  mean_absolute_face_count_error: number;
  average_ms_per_image: number;
  warmup_ms: number;
};
type IdentityMetric = {
  model: string;
  error?: string;
  threshold_source?: string;
  production_supported?: boolean;
  active_for_login?: boolean;
  threshold?: number;
  pair_count?: number;
  accuracy_pct?: number;
  precision_pct?: number | null;
  recall_pct?: number | null;
  false_accept_rate_pct?: number | null;
  false_reject_rate_pct?: number | null;
  average_ms_per_image?: number;
  warmup_ms?: number;
};
type BenchmarkResult = {
  success: true;
  benchmark_type: BenchmarkPage;
  sample_count?: number;
  pair_count?: number;
  image_count?: number;
  configuration?: Record<string, string | number | string[]>;
  preprocessing_ms?: number;
  benchmark_total_ms: number;
  accuracy_definition: string;
  results: (RecognitionMetric | IdentityMetric)[];
};
type BenchmarkRun = {
  id: string;
  page: BenchmarkPage;
  sample_count: number;
  result_data: BenchmarkResult;
  created_at: string;
};
type RecognitionSample = { id: string; file: File; expectedFaces: string };
type IdentityPair = { id: string; first: File | null; second: File | null; samePerson: boolean };

const detectors = [
  { id: "retinaface", label: "RetinaFace" },
  { id: "mediapipe", label: "MediaPipe" },
  { id: "opencv", label: "OpenCV" },
  { id: "ensemble", label: "Ensemble" },
] as const;
const embeddingModels = ["Facenet512", "ArcFace", "VGG-Face", "Facenet", "OpenFace", "DeepFace", "DeepID", "Dlib", "SFace", "GhostFaceNet"] as const;
const inputClass = "h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-950";
const cardClass = "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-7";

export default function FaceModelBenchmark() {
  const [page, setPage] = useState<BenchmarkPage>("recognition");
  const [recognitionSamples, setRecognitionSamples] = useState<RecognitionSample[]>([]);
  const [selectedDetectors, setSelectedDetectors] = useState<string[]>(["retinaface", "mediapipe", "opencv"]);
  const [pairs, setPairs] = useState<IdentityPair[]>([
    { id: "pair-1", first: null, second: null, samePerson: true },
    { id: "pair-2", first: null, second: null, samePerson: false },
  ]);
  const [selectedModels, setSelectedModels] = useState<string[]>(["Facenet512", "ArcFace"]);
  const [result, setResult] = useState<BenchmarkResult | null>(null);
  const [history, setHistory] = useState<BenchmarkRun[]>([]);
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setHistoryError("");
    try {
      const response = await fetch("/api/admin/model-benchmark", { cache: "no-store" });
      const body = await response.json() as { runs?: BenchmarkRun[]; error?: string };
      if (!response.ok) throw new Error(body.error || "Could not load benchmark history.");
      setHistory(body.runs ?? []);
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : "Could not load benchmark history.");
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  function addRecognitionFiles(fileList: FileList | null) {
    if (!fileList) return;
    const newSamples = Array.from(fileList).map((file, index) => ({
      id: `${Date.now()}-${index}`,
      file,
      expectedFaces: "1",
    }));
    setRecognitionSamples((current) => [...current, ...newSamples].slice(0, 8));
    setError("");
  }

  function toggleDetector(detector: string) {
    setSelectedDetectors((current) => current.includes(detector)
      ? current.filter((item) => item !== detector)
      : [...current, detector]);
  }

  function toggleEmbeddingModel(model: string) {
    setSelectedModels((current) => current.includes(model)
      ? current.filter((item) => item !== model)
      : [...current, model]);
  }

  function updatePair(id: string, patch: Partial<IdentityPair>) {
    setPairs((current) => current.map((pair) => pair.id === id ? { ...pair, ...patch } : pair));
    setError("");
  }

  async function runBenchmark() {
    setError("");
    setNotice("");
    setResult(null);
    const form = new FormData();
    form.append("page", page);

    if (page === "recognition") {
      if (!recognitionSamples.length) {
        setError("Add at least one recognition image and enter the expected number of visible faces.");
        return;
      }
      if (selectedDetectors.length < 2) {
        setError("Select at least two detector models to compare.");
        return;
      }
      const counts = recognitionSamples.map((sample) => Number(sample.expectedFaces));
      if (counts.some((count) => !Number.isInteger(count) || count < 0 || count > 50)) {
        setError("Every expected face count must be a whole number from 0 to 50.");
        return;
      }
      recognitionSamples.forEach((sample) => form.append("images", sample.file, sample.file.name));
      form.append("expected_face_counts", JSON.stringify(counts));
      form.append("detector_backends", JSON.stringify(selectedDetectors));
    } else {
      const completePairs = pairs.filter((pair) => pair.first && pair.second);
      if (completePairs.length < 2) {
        setError("Add at least two complete image pairs.");
        return;
      }
      if (!completePairs.some((pair) => pair.samePerson) || !completePairs.some((pair) => !pair.samePerson)) {
        setError("Label at least one pair as the same person and one pair as different people.");
        return;
      }
      if (!selectedModels.length) {
        setError("Select at least one DeepFace embedding model.");
        return;
      }
      completePairs.forEach((pair) => {
        form.append("pair_images", pair.first!, pair.first!.name);
        form.append("pair_images", pair.second!, pair.second!.name);
      });
      form.append("pair_labels", JSON.stringify(completePairs.map((pair) => pair.samePerson)));
      form.append("embedding_models", JSON.stringify(selectedModels));
    }

    setRunning(true);
    try {
      const response = await fetch("/api/admin/model-benchmark", { method: "POST", body: form, cache: "no-store" });
      const body = await response.json() as { result?: BenchmarkResult; run?: BenchmarkRun | null; historySaved?: boolean; historyWarning?: string; error?: string };
      if (!response.ok || !body.result) throw new Error(body.error || "Could not run the model benchmark.");
      setResult(body.result);
      if (body.run) setHistory((current) => [body.run!, ...current.filter((item) => item.id !== body.run!.id)].slice(0, 8));
      setNotice(body.historyWarning || (body.historySaved ? "Comparison complete. Summary metrics saved; uploaded images were not stored." : "Comparison complete. Uploaded images were not stored."));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not run the model benchmark.");
    } finally {
      setRunning(false);
    }
  }

  const resultTitle = page === "recognition" ? "Recognition detector comparison" : "Enrollment and face-login model comparison";

  return (
    <section className={`${cardClass} space-y-5`}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300"><Activity size={14} /> Administrator tools</p>
          <h2 className="mt-1.5 text-xl font-semibold text-slate-950 dark:text-white">Model performance benchmark</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">Compare DeepFace detector and identity models on labeled examples. Save any threshold changes above first. The benchmark processes uploads temporarily and stores only summary metrics.</p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
          <button type="button" onClick={() => { setPage("recognition"); setResult(null); setError(""); }} className={`rounded-lg px-3 py-2 text-xs font-semibold ${page === "recognition" ? "bg-blue-700 text-white" : "text-slate-600 dark:text-slate-300"}`}>Recognition</button>
          <button type="button" onClick={() => { setPage("identity"); setResult(null); setError(""); }} className={`rounded-lg px-3 py-2 text-xs font-semibold ${page === "identity" ? "bg-blue-700 text-white" : "text-slate-600 dark:text-slate-300"}`}>Enrollment + login</button>
        </div>
      </header>

      {page === "recognition" ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs leading-5 text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">Add images with the expected number of visible faces. “Count accuracy” is the share of images where the detector returned exactly that count; it is not bounding-box precision or recall. Use a representative labeled set for useful comparisons.</div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"><Plus size={15} /> Add test images<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => { addRecognitionFiles(event.target.files); event.currentTarget.value = ""; }} /></label>
            <span className="text-xs text-slate-500 dark:text-slate-400">Up to 8 images · 6 MB each · 24 MB total · zero to fifty faces per image</span>
          </div>
          {recognitionSamples.length > 0 && <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 dark:divide-slate-700 dark:border-slate-700">{recognitionSamples.map((sample) => <li key={sample.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-800 dark:text-slate-200" title={sample.file.name}>{sample.file.name}</span>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">Expected faces<input type="number" min={0} max={50} step={1} value={sample.expectedFaces} onChange={(event) => setRecognitionSamples((current) => current.map((item) => item.id === sample.id ? { ...item, expectedFaces: event.target.value } : item))} className={`${inputClass} h-9 w-20`} /></label>
            <button type="button" onClick={() => setRecognitionSamples((current) => current.filter((item) => item.id !== sample.id))} aria-label={`Remove ${sample.file.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"><Trash2 size={15} /></button>
          </li>)}</ul>}
          <div><p className="mb-2 text-xs font-semibold text-slate-800 dark:text-slate-200">Detector models to compare</p><div className="flex flex-wrap gap-2">{detectors.map((detector) => <label key={detector.id} className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${selectedDetectors.includes(detector.id) ? "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-100" : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"}`}><input type="checkbox" checked={selectedDetectors.includes(detector.id)} onChange={() => toggleDetector(detector.id)} className="accent-blue-700" />{detector.label}</label>)}</div></div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs leading-5 text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">For each pair, label whether both images show the same person. FaceNet512 and ArcFace use your last saved login thresholds; other DeepFace models use their built-in tuned thresholds and are benchmark candidates only. Save threshold changes above before running. Include varied lighting and poses, and use people who consented to biometric testing. Models may need to download weights on first use. Images are processed temporarily and discarded after the run.</div>
          <div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-slate-800 dark:text-slate-200">DeepFace embedding models</p><p className="text-[10px] text-slate-500 dark:text-slate-400">Choose up to 4 per run. Only the current production models are used for sign-in.</p></div><div className="grid gap-3 sm:grid-cols-2">{embeddingModels.map((model) => <label key={model} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${selectedModels.includes(model) ? "border-blue-300 bg-blue-50 text-blue-950 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100" : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"}`}><input type="checkbox" checked={selectedModels.includes(model)} disabled={!selectedModels.includes(model) && selectedModels.length >= 4} onChange={() => toggleEmbeddingModel(model)} className="size-4 accent-blue-700" />{model}<span className={`ml-auto text-[9px] font-medium ${model === "Facenet512" || model === "ArcFace" ? "text-emerald-700 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}`}>{model === "Facenet512" || model === "ArcFace" ? "Production option" : "Benchmark only"}</span></label>)}</div></div>
          <div className="space-y-3">{pairs.map((pair, index) => <div key={pair.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="mb-3 flex items-center justify-between gap-3"><p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Identity pair {index + 1}</p><button type="button" onClick={() => setPairs((current) => current.filter((item) => item.id !== pair.id))} aria-label={`Remove identity pair ${index + 1}`} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"><Trash2 size={14} /></button></div>
            <div className="grid gap-3 md:grid-cols-2"><FilePicker label="Image A" file={pair.first} onChange={(file) => updatePair(pair.id, { first: file })} /><FilePicker label="Image B" file={pair.second} onChange={(file) => updatePair(pair.id, { second: file })} /></div>
            <div className="mt-3 inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800"><button type="button" onClick={() => updatePair(pair.id, { samePerson: true })} className={`rounded-md px-3 py-1.5 text-[11px] font-semibold ${pair.samePerson ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500 dark:text-slate-300"}`}>Same person</button><button type="button" onClick={() => updatePair(pair.id, { samePerson: false })} className={`rounded-md px-3 py-1.5 text-[11px] font-semibold ${!pair.samePerson ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500 dark:text-slate-300"}`}>Different people</button></div>
          </div>)}</div>
          <button type="button" disabled={pairs.length >= 8} onClick={() => setPairs((current) => [...current, { id: `pair-${Date.now()}`, first: null, second: null, samePerson: true }])} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"><Plus size={14} /> Add identity pair</button>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Up to 8 pairs · 6 MB per image · 24 MB total · benchmark uses one clear face per image.</p>
        </div>
      )}

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
      {notice && <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"><CheckCircle2 size={16} className="mt-0.5 shrink-0" />{notice}</p>}
      <button type="button" onClick={() => void runBenchmark()} disabled={running} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">{running ? <><LoaderCircle size={16} className="animate-spin" />Running model comparisons…</> : <><Activity size={16} />Run benchmark</>}</button>

      {result && <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{resultTitle}</h3><p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">{result.benchmark_type === "recognition" ? `${result.sample_count} labeled images` : `${result.pair_count} labeled pairs · ${result.image_count} images`} · total {formatMs(result.benchmark_total_ms)}</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-emerald-800 dark:bg-slate-900 dark:text-emerald-300"><Clock3 size={12} /> Includes model warm-up</span></div>
        <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300">{result.accuracy_definition}</p>
        {result.benchmark_type === "recognition" ? <RecognitionResults results={result.results as RecognitionMetric[]} /> : <IdentityResults results={result.results as IdentityMetric[]} />}
        {typeof result.preprocessing_ms === "number" && <p className="text-[10px] text-slate-500 dark:text-slate-400">Shared face alignment and preprocessing: {formatMs(result.preprocessing_ms)}</p>}
      </div>}

      <div className="border-t border-slate-200 pt-5 dark:border-slate-700">
        <div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent benchmark summaries</h3><p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Only aggregate results are retained; uploaded images are not saved.</p></div><button type="button" onClick={() => void loadHistory()} disabled={loadingHistory} className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:text-blue-300 dark:hover:bg-blue-950/50">Refresh</button></div>
        {loadingHistory ? <div role="status" aria-label="Loading benchmark history" aria-busy="true" className="mt-3 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"><span className="sr-only">Loading benchmark history…</span>{Array.from({ length: 3 }, (_, index) => <div key={index} className="flex items-center justify-between gap-4 border-b border-slate-100 px-3 py-3 last:border-b-0 dark:border-slate-700"><div className="min-w-0 flex-1 space-y-2"><Skeleton className="h-3.5 w-52 max-w-[75%]" /><Skeleton className="h-3 w-36 max-w-[50%]" /></div><Skeleton className="h-3 w-24 shrink-0" /></div>)}</div> : historyError ? <p role="status" className="mt-3 rounded-xl bg-amber-50 px-3 py-3 text-xs leading-5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{historyError}</p> : history.length ? <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-700 dark:border-slate-700">{history.map((run) => {
          const expanded = expandedRunId === run.id;
          return <li key={run.id}>
            <button type="button" aria-expanded={expanded} onClick={() => setExpandedRunId(expanded ? null : run.id)} className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60">
              <span><span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">{run.page === "recognition" ? "Recognition detectors" : "Enrollment and login models"} · {run.sample_count} {run.page === "recognition" ? "images" : "pairs"}</span><span className="mt-0.5 block text-[10px] text-slate-500 dark:text-slate-400">{new Date(run.created_at).toLocaleString()}</span></span>
              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{formatMs(run.result_data.benchmark_total_ms)} total · {expanded ? "Hide results" : "Show results"}</span>
            </button>
            {expanded && <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
              <p className="text-[10px] leading-5 text-slate-600 dark:text-slate-300">{run.result_data.accuracy_definition}</p>
              {run.page === "recognition" ? <RecognitionResults results={run.result_data.results as RecognitionMetric[]} /> : <IdentityResults results={run.result_data.results as IdentityMetric[]} />}
              {run.result_data.configuration && <p className="text-[10px] leading-5 text-slate-500 dark:text-slate-400">Configuration at run time: {Object.entries(run.result_data.configuration).map(([key, value]) => `${key.replaceAll("_", " ")}: ${Array.isArray(value) ? value.join(", ") : value}`).join(" · ")}</p>}
            </div>}
          </li>;
        })}</ul> : <p className="mt-3 rounded-xl bg-slate-50 px-3 py-4 text-center text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">No benchmark runs yet.</p>}
      </div>
    </section>
  );
}

function FilePicker({ label, file, onChange }: { label: string; file: File | null; onChange: (file: File | null) => void }) {
  return <label className="block min-w-0 text-[11px] font-semibold text-slate-600 dark:text-slate-300">{label}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onChange(event.target.files?.[0] ?? null)} className="mt-1.5 block w-full text-[11px] file:mr-2 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-800 dark:file:bg-blue-950 dark:file:text-blue-200" /><span className="mt-1 block truncate font-normal text-slate-500 dark:text-slate-400">{file?.name ?? "Choose one clear face image"}</span></label>;
}

function RecognitionResults({ results }: { results: RecognitionMetric[] }) {
  const bestAccuracy = Math.max(...results.map((item) => item.face_count_accuracy_pct));
  const fastest = Math.min(...results.map((item) => item.average_ms_per_image));
  return <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"><table className="w-full min-w-[620px] text-left text-[11px]"><thead className="bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-300"><tr><th className="px-3 py-2.5">Detector</th><th className="px-3 py-2.5">Count accuracy</th><th className="px-3 py-2.5">Avg / image</th><th className="px-3 py-2.5">Warm-up</th><th className="px-3 py-2.5">Mean count error</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-700">{results.map((item) => <tr key={item.model}><td className="px-3 py-3 font-semibold text-slate-900 dark:text-slate-100">{item.model}</td><td className="px-3 py-3 text-slate-700 dark:text-slate-200">{item.face_count_accuracy_pct.toFixed(2)}% {item.face_count_accuracy_pct === bestAccuracy && <span className="ml-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Best</span>}</td><td className="px-3 py-3 text-slate-700 dark:text-slate-200">{formatMs(item.average_ms_per_image)} {item.average_ms_per_image === fastest && <span className="ml-1 rounded-full bg-blue-100 px-1.5 py-0.5 text-[9px] text-blue-800 dark:bg-blue-950 dark:text-blue-200">Fastest</span>}</td><td className="px-3 py-3 text-slate-600 dark:text-slate-300">{formatMs(item.warmup_ms)}</td><td className="px-3 py-3 text-slate-600 dark:text-slate-300">{item.mean_absolute_face_count_error.toFixed(2)}</td></tr>)}</tbody></table></div>;
}

function IdentityResults({ results }: { results: IdentityMetric[] }) {
  const validResults = results.filter((item) => typeof item.accuracy_pct === "number" && typeof item.average_ms_per_image === "number");
  const bestAccuracy = validResults.length ? Math.max(...validResults.map((item) => item.accuracy_pct!)) : null;
  const fastest = validResults.length ? Math.min(...validResults.map((item) => item.average_ms_per_image!)) : null;
  return <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"><table className="w-full min-w-[800px] text-left text-[11px]"><thead className="bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-300"><tr><th className="px-3 py-2.5">Embedding model</th><th className="px-3 py-2.5">Accuracy</th><th className="px-3 py-2.5">False accept</th><th className="px-3 py-2.5">False reject</th><th className="px-3 py-2.5">Threshold</th><th className="px-3 py-2.5">Avg / image</th><th className="px-3 py-2.5">Warm-up</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-700">{results.map((item) => <tr key={item.model}><td className="px-3 py-3 font-semibold text-slate-900 dark:text-slate-100">{item.model}<span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-medium ${item.production_supported ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>{item.production_supported ? item.active_for_login ? "Active for login" : "Production option" : "Candidate"}</span>{item.error && <p className="mt-1 max-w-48 text-[10px] font-normal text-rose-700 dark:text-rose-300">{item.error}</p>}</td>{item.error ? <td className="px-3 py-3 text-slate-500" colSpan={6}>Could not benchmark this model.</td> : <><td className="px-3 py-3 text-slate-700 dark:text-slate-200">{percent(item.accuracy_pct)} {item.accuracy_pct === bestAccuracy && <span className="ml-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Best</span>}</td><td className="px-3 py-3 text-slate-700 dark:text-slate-200">{percent(item.false_accept_rate_pct)}</td><td className="px-3 py-3 text-slate-700 dark:text-slate-200">{percent(item.false_reject_rate_pct)}</td><td className="px-3 py-3 text-slate-600 dark:text-slate-300"><span className="block">{item.threshold?.toFixed(3) ?? "—"}</span><span className="text-[9px] text-slate-400">{item.threshold_source}</span></td><td className="px-3 py-3 text-slate-700 dark:text-slate-200">{item.average_ms_per_image != null
  ? formatMs(item.average_ms_per_image)
  : "N/A"} {item.average_ms_per_image === fastest && <span className="ml-1 rounded-full bg-blue-100 px-1.5 py-0.5 text-[9px] text-blue-800 dark:bg-blue-950 dark:text-blue-200">Fastest</span>}</td><td className="px-3 py-3 text-slate-600 dark:text-slate-300"><td className="px-3 py-3 text-slate-600 dark:text-slate-300">
  {item.warmup_ms != null
    ? formatMs(item.warmup_ms)
    : "N/A"}
</td></td></>}</tr>)}</tbody></table></div>;
}

function percent(value: number | null | undefined) {
  return typeof value === "number" ? `${value.toFixed(2)}%` : "—";
}

function formatMs(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${value.toFixed(1)} ms`;
}
