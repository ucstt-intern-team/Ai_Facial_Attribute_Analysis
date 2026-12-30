
"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Info,
  ImagePlus,
  LoaderCircle,
  ScanFace,
  ShieldAlert,
  Sparkles,
  Upload,
  UserRoundSearch,
  UsersRound,
  X,
} from "lucide-react";
import { useWorkspacePage } from "../_components/workspace-page-context";

type PageMode = "my-profile" | "group-photo" | "student-search";
type ModelValues = Record<string, number>;

type ProfileMatch = {
  name: string;
  email: string;
  matched: boolean;
  similarity_score_pct: number;
  model: string;
  compared_models: string[];
  model_distances: ModelValues;
  thresholds: ModelValues;
  score_note: string;
};

type GroupFace = {
  face_index: number;
  bounding_box: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  similarity_score_pct: number;
  model_distances: ModelValues;
  thresholds: ModelValues;
  is_match: boolean;
};

type GroupMatch = {
  model: string;
  compared_models: string[];
  group_image_width: number;
  group_image_height: number;
  face_count: number;
  compared_face_count: number;
  skipped_face_count: number;
  match_count: number;
  faces: GroupFace[];
  score_note: string;
};

type StudentSearchMatch = {
  name: string;
  email: string;
  major: string | null;
  academic_year: string | null;
  roll_no: string | null;
  similarity_score_pct: number;
  model_distances: ModelValues;
  thresholds: ModelValues;
};

type StudentSearchResult = {
  found: boolean;
  matches: StudentSearchMatch[];
  enrolled_student_count: number;
  model: string;
  compared_models: string[];
  score_note: string;
};

function useObjectUrl(file: File | null) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    setUrl(nextUrl);

    return () => URL.revokeObjectURL(nextUrl);
  }, [file]);

  return url;
}

function errorMessage(
  payload: { error?: unknown; detail?: unknown },
  fallback: string
) {
  if (typeof payload.error === "string") return payload.error;
  if (typeof payload.detail === "string") return payload.detail;
  return fallback;
}

const allowedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const maxImageBytes = 6 * 1024 * 1024;

export default function FaceMatchingPage() {
  const { role } = useWorkspacePage();
  const isStudentAffairs = role === "student_affairs";
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const selfFileInputRef = useRef<HTMLInputElement>(null);
  const targetFileInputRef = useRef<HTMLInputElement>(null);
  const groupFileInputRef = useRef<HTMLInputElement>(null);
  const studentFileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<PageMode>(isStudentAffairs ? "student-search" : "my-profile");
  const [cameraOpen, setCameraOpen] = useState(false);

  const [selfImage, setSelfImage] = useState<File | null>(null);
  const [targetImage, setTargetImage] = useState<File | null>(null);
  const [groupImage, setGroupImage] = useState<File | null>(null);
  const [studentImage, setStudentImage] = useState<File | null>(null);

  const [profileResult, setProfileResult] =
    useState<ProfileMatch | null>(null);

  const [groupResult, setGroupResult] =
    useState<GroupMatch | null>(null);
  const [studentResult, setStudentResult] = useState<StudentSearchResult | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selfPreview = useObjectUrl(selfImage);
  const targetPreview = useObjectUrl(targetImage);
  const groupPreview = useObjectUrl(groupImage);
  const studentPreview = useObjectUrl(studentImage);

  useEffect(() => {
    setMode(isStudentAffairs ? "student-search" : "my-profile");
  }, [isStudentAffairs]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  function validateImage(file: File): string | null {
    if (!allowedImageTypes.has(file.type)) {
      return "Choose a JPEG, PNG, or WebP image.";
    }

    if (!file.size || file.size > maxImageBytes) {
      return "Each image must be between 1 byte and 6 MB.";
    }

    return null;
  }

  async function openCamera() {
    setError("");
    setProfileResult(null);
    setStudentResult(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "Camera access is unavailable in this browser. Upload an image instead."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setError(
        "Could not open the camera. Allow camera access or upload an image."
      );
    }
  }

  function closeCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOpen(false);
  }

  async function compareWithMyProfile(file: File) {
    setBusy(true);
    setError("");
    setProfileResult(null);

    try {
      const body = new FormData();
      body.set("file", file);

      const response = await fetch("/api/face/match", {
        method: "POST",
        body,
        cache: "no-store",
      });

      const payload = (await response.json()) as ProfileMatch & {
        error?: unknown;
        detail?: unknown;
      };

      if (!response.ok) {
        throw new Error(
          errorMessage(
            payload,
            "Could not compare this face with your enrolled profile."
          )
        );
      }

      setProfileResult(payload);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Face matching is temporarily unavailable."
      );
    } finally {
      setBusy(false);
    }
  }

  async function captureAndCompare() {
    const video = videoRef.current;

    if (
      !video ||
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      setError(
        "Wait until the camera preview is ready, then capture again."
      );
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    canvas.getContext("2d")?.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.92);
    });

    if (!blob) {
      setError(
        "The camera frame could not be captured. Try again or upload an image."
      );
      return;
    }

    const capture = new File(
      [blob],
      `face-match-${Date.now()}.jpg`,
      { type: "image/jpeg" }
    );

    if (mode === "student-search") {
      setStudentImage(capture);
    } else {
      setSelfImage(capture);
    }
    closeCamera();

    if (mode === "student-search") await searchStudents(capture);
    else await compareWithMyProfile(capture);
  }

  function chooseSelfImage(file?: File) {
    if (!file) return;

    const validationError = validateImage(file);

    if (validationError) {
      setError(validationError);

      if (selfFileInputRef.current) {
        selfFileInputRef.current.value = "";
      }

      return;
    }

    if (cameraOpen) {
      closeCamera();
    }

    setError("");
    setProfileResult(null);
    setSelfImage(file);
  }

  function clearSelfImage() {
    setSelfImage(null);
    setProfileResult(null);
    setError("");

    if (selfFileInputRef.current) {
      selfFileInputRef.current.value = "";
    }
  }

  function chooseTargetImage(file?: File) {
    if (!file) return;

    const validationError = validateImage(file);
    setError(validationError ?? "");

    if (validationError) return;

    setTargetImage(file);
    setGroupResult(null);
  }

  function chooseGroupImage(file?: File) {
    if (!file) return;

    const validationError = validateImage(file);
    setError(validationError ?? "");

    if (validationError) return;

    setGroupImage(file);
    setGroupResult(null);
  }

  async function compareGroupPhoto() {
    if (!targetImage || !groupImage) {
      setError(
        "Upload both the single-person photo and the group photo first."
      );
      return;
    }

    setBusy(true);
    setError("");
    setGroupResult(null);

    try {
      const body = new FormData();
      body.set("target_file", targetImage);
      body.set("group_file", groupImage);

      const response = await fetch("/api/face/match-group", {
        method: "POST",
        body,
        cache: "no-store",
      });

      const payload = (await response.json()) as GroupMatch & {
        error?: unknown;
        detail?: unknown;
      };

      if (!response.ok) {
        throw new Error(
          errorMessage(
            payload,
            "Could not search for this face in the group photo."
          )
        );
      }

      setGroupResult(payload);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Group photo matching is temporarily unavailable."
      );
    } finally {
      setBusy(false);
    }
  }

  async function searchStudents(file: File) {
    setBusy(true);
    setError("");
    setStudentResult(null);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/face/student-search", { method: "POST", body, cache: "no-store" });
      const payload = await response.json() as StudentSearchResult & { error?: unknown; detail?: unknown };
      if (!response.ok) throw new Error(errorMessage(payload, "Could not search the enrolled student directory."));
      setStudentResult(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Student face search is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  function chooseStudentImage(file?: File) {
    if (!file) return;
    const validationError = validateImage(file);
    if (validationError) {
      setError(validationError);
      if (studentFileInputRef.current) studentFileInputRef.current.value = "";
      return;
    }
    if (cameraOpen) closeCamera();
    setError("");
    setStudentResult(null);
    setStudentImage(file);
  }

  function selectMode(nextMode: PageMode) {
    if (cameraOpen) {
      closeCamera();
    }

    setMode(nextMode);
    setError("");
    setProfileResult(null);
    setGroupResult(null);
    setStudentResult(null);
  }

  return (
    <section className="mx-auto max-w-[1320px] space-y-6">
      <header className="rounded-3xl border border-[#29415f] bg-[#12263f] p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#35516f] bg-[#1a3553] px-3 py-1.5 text-xs font-semibold text-[#bfdbfe]">
              <UserRoundSearch size={15} />
              {isStudentAffairs ? "University face search" : "Private face check"}
            </span>

            <h2 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {isStudentAffairs ? "Student face search" : "Face check"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#c3d2e3]">
              {isStudentAffairs
                ? "Search the enrolled student directory with a face photo, check your own profile, or compare faces in a group photo."
                : "Check a photo against only your own enrolled face profile. Other students’ face records are never searched."}
            </p>
          </div>

        </div>

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#29415f] bg-[#0d1d31] p-4 text-[#dbeafe]">
          <Info
             size={18}
              className="mt-0.5 shrink-0 text-[#8bbcff]"
          />
          <p className="text-xs leading-5 text-[#dbeafe]">
            Similarity is a ranking score, not a probability or proof of
            identity. These comparisons do not run a liveness check.
            Uploaded and captured images are processed for the request and
            are not saved by Face matching.
          </p>
        </div>
      </header>

      {isStudentAffairs && <div
        className="grid w-full max-w-3xl grid-cols-1 gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:grid-cols-3"
        role="tablist"
        aria-label="Face matching modes"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "my-profile"}
          onClick={() => selectMode("my-profile")}
          className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-xs font-semibold transition ${
            mode === "my-profile"
              ? "bg-blue-700 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          My enrolled profile
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "group-photo"}
          onClick={() => selectMode("group-photo")}
          className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-xs font-semibold transition ${
            mode === "group-photo"
              ? "bg-blue-700 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <UsersRound size={15} />
          Find me in a group photo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "student-search"}
          onClick={() => selectMode("student-search")}
          className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-xs font-semibold transition ${mode === "student-search" ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
        >
          <UserRoundSearch size={15} />
          Search student directory
        </button>
      </div>}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-5 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {mode === "my-profile" ? (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(360px,.9fr)_minmax(0,1.1fr)]">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-700">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Camera size={17} className="text-blue-700 dark:text-blue-300" />
                Camera and image
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Only your signed-in account’s enrollment is used for this check.
              </p>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              {/* Camera preview - only displays the live camera */}
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-slate-950">
                {cameraOpen ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-slate-300">
                    <CameraOff size={30} className="text-blue-300" />
                    <p className="mt-3 text-sm font-medium">
                      Camera is closed
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Open the camera to capture an image.
                    </p>
                  </div>
                )}
              </div>

              {/* Camera controls */}
              <div className="flex flex-wrap gap-2">
                {!cameraOpen ? (
                  <button
                    type="button"
                    onClick={() => void openCamera()}
                    disabled={busy}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Camera size={15} />
                    Open camera
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => void captureAndCompare()}
                      disabled={busy}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:opacity-50"
                    >
                      {busy ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        <ScanFace size={15} />
                      )}
                      {busy ? "Comparing…" : "Capture and compare"}
                    </button>

                    <button
                      type="button"
                      onClick={closeCamera}
                      disabled={busy}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <CameraOff size={14} />
                      Close
                    </button>
                  </>
                )}
              </div>

              {/* Upload section */}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-700">
                <label
                  htmlFor="face-match-self-image"
                  className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100"
                >
                  <ImagePlus size={17} className="text-blue-700 dark:text-blue-300" />
                  Upload an image
                </label>

                <input
                  id="face-match-self-image"
                  ref={selfFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={(event) =>
                    chooseSelfImage(event.target.files?.[0])
                  }
                  className="mt-3 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:file:bg-blue-950 dark:file:text-blue-200"
                />

                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  JPEG, PNG, or WebP · up to 6 MB · one face
                </p>

                {/* Uploaded image preview - separate from camera */}
                {selfPreview && (
                  <div className="relative mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-700">
                    <img
                      src={selfPreview}
                      alt="Uploaded face preview"
                      className="max-h-56 w-full object-contain"
                    />

                    <div className="absolute left-2 top-2 rounded-lg bg-slate-950/70 px-2 py-1 text-[10px] font-semibold text-white">
                      Uploaded image
                    </div>
                  </div>
                )}

                {/* Selected filename and clear button */}
                {selfImage && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 dark:border-blue-900/60 dark:bg-blue-950/30">
                    <span className="min-w-0 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                      {selfImage.name}
                    </span>

                    <button
                      type="button"
                      aria-label="Clear selected image"
                      onClick={clearSelfImage}
                      disabled={busy}
                      className="flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}

                {/* Compare button */}
                {selfImage && (
                  <button
                    type="button"
                    onClick={() => void compareWithMyProfile(selfImage)}
                    disabled={busy}
                    className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:opacity-50"
                  >
                    {busy ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <Upload size={15} />
                    )}
                    {busy
                      ? "Checking your enrollment…"
                      : "Compare with my enrollment"}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Profile result */}
          <section
            className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5"
            aria-live="polite"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Your profile result
            </h3>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              The submitted face is compared only with the enrollment linked
              to your signed-in account.
            </p>

            {busy && (
              <LoadingMessage label="Comparing with your face enrollment…" />
            )}

            {!profileResult && !busy && !error && (
              <EmptyMessage
                icon={<ScanFace size={25} />}
                title="No comparison yet"
                description="Capture or upload one face to check it against your own saved enrollment."
              />
            )}

            {profileResult && !busy && (
              <div className="mt-5 space-y-4">
                <div
                  className={`flex items-start gap-3 rounded-2xl border p-4 ${
                    profileResult.matched
                      ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/70 dark:bg-emerald-950/30"
                      : "border-amber-200 bg-amber-50 dark:border-amber-900/70 dark:bg-amber-950/30"
                  }`}
                >
                  {profileResult.matched ? (
                    <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                  ) : (
                    <ShieldAlert size={19} className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-300" />
                  )}

                  <div>
                    <p
                      className={`text-sm font-bold ${
                        profileResult.matched
                          ? "text-emerald-950 dark:text-emerald-100"
                          : "text-amber-950 dark:text-amber-100"
                      }`}
                    >
                      {profileResult.matched
                        ? "Matches your enrolled profile"
                        : "This face does not match your enrolled profile"}
                    </p>

                    <p
                      className={`mt-1 text-xs ${
                        profileResult.matched
                          ? "text-emerald-900/80 dark:text-emerald-100/80"
                          : "text-amber-900/80 dark:text-amber-100/80"
                      }`}
                    >
                      {profileResult.name}
                      {profileResult.email
                        ? ` · ${profileResult.email}`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-950/50">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Similarity score
                      </p>

                      <p className="mt-1 text-4xl font-black tabular-nums text-blue-800 dark:text-blue-200">
                        {profileResult.similarity_score_pct.toFixed(1)}%
                      </p>
                    </div>

                    <span className="rounded-full bg-white px-3 py-1 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {profileResult.compared_models.join(" + ")}
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        profileResult.matched
                          ? "bg-emerald-500"
                          : "bg-blue-600"
                      }`}
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, profileResult.similarity_score_pct)
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {profileResult.compared_models.map((model) => (
                      <span
                        key={model}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[10px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      >
                        {model} distance{" "}
                        {profileResult.model_distances[model]?.toFixed(4)}
                        {" · "}threshold{" "}
                        {profileResult.thresholds[model]?.toFixed(4)}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                  {profileResult.score_note} This check uses your account’s
                  one enrolled profile and never searches other users’
                  templates.
                </p>
              </div>
            )}
          </section>
        </div>
      ) : mode === "group-photo" ? (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(380px,.9fr)_minmax(0,1.1fr)]">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-700">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <UsersRound size={17} className="text-blue-700 dark:text-blue-300" />
                Compare two images
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Provide one clear reference face and a group photo to search.
              </p>
            </div>

            <div className="space-y-5 p-4 sm:p-5">
              <ImageUploadField
                id="group-face-image"
                title="Group photo"
                description="Choose the photo that contains the person you want to find."
                inputRef={groupFileInputRef}
                previewUrl={groupPreview}
                previewAlt="Group photo"
                fileName={groupImage?.name}
                disabled={busy}
                onChange={chooseGroupImage}
                onClear={() => {
                  setGroupImage(null);
                  setGroupResult(null);
                  if (groupFileInputRef.current) {
                    groupFileInputRef.current.value = "";
                  }
                }}
              />

              <ImageUploadField
                id="target-face-image"
                title="Single-person reference photo"
                description="Upload a clear photo of the person to look for in the group."
                inputRef={targetFileInputRef}
                previewUrl={targetPreview}
                previewAlt="Reference face"
                fileName={targetImage?.name}
                disabled={busy}
                onChange={chooseTargetImage}
                onClear={() => {
                  setTargetImage(null);
                  setGroupResult(null);
                  if (targetFileInputRef.current) {
                    targetFileInputRef.current.value = "";
                  }
                }}
              />

              <button
                type="button"
                onClick={() => void compareGroupPhoto()}
                disabled={busy || !targetImage || !groupImage}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <ScanFace size={15} />
                )}
                {busy
                  ? "Searching group photo…"
                  : "Find reference face in group photo"}
              </button>

              <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                This mode compares the two uploaded images only. It does not
                use face-enrollment records.
              </p>
            </div>
          </section>

          {/* Group photo results */}
          <section
            className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5"
            aria-live="polite"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Group photo results
                </h3>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Each detected face is ranked against your single-person reference.
                </p>
              </div>

              {groupResult && (
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                  {groupResult.face_count} faces detected
                </span>
              )}
            </div>

            {busy && (
              <LoadingMessage label="Comparing the reference face with the group…" />
            )}

            {!groupResult && !busy && !error && (
              <EmptyMessage
                icon={<UsersRound size={25} />}
                title="No group search yet"
                description="Upload both images, then search for the reference face in the group photo."
              />
            )}

            {groupResult && !busy && (
              <div className="mt-4 space-y-4">
                <div
                  className={`flex items-start gap-3 rounded-2xl border p-4 ${
                    groupResult.match_count
                      ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/70 dark:bg-emerald-950/30"
                      : "border-amber-200 bg-amber-50 dark:border-amber-900/70 dark:bg-amber-950/30"
                  }`}
                >
                  {groupResult.match_count ? (
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                  ) : (
                    <Sparkles size={18} className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-300" />
                  )}

                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {groupResult.match_count
                        ? "Reference face found in the group photo"
                        : groupResult.faces.length
                          ? "Your reference face was not found in this group photo"
                          : "No match could be found in this group photo"}
                    </p>

                    <p className="mt-1 text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                      {groupResult.match_count
                        ? `${groupResult.match_count} face${groupResult.match_count === 1 ? "" : "s"} met the active model thresholds.`
                        : groupResult.faces[0]
                          ? `No face met the active thresholds. The closest candidate was face #${groupResult.faces[0].face_index} with a ${groupResult.faces[0].similarity_score_pct.toFixed(1)}% match score.`
                          : "Faces were detected, but none could be compared clearly."}
                      {" "}Compared {groupResult.compared_face_count} faces with{" "}
                      {groupResult.compared_models.join(" + ")}
                      {groupResult.skipped_face_count
                        ? ` · ${groupResult.skipped_face_count} face${groupResult.skipped_face_count === 1 ? "" : "s"} skipped`
                        : ""}
                      .
                    </p>
                  </div>
                </div>

                {groupPreview && groupResult.faces.length > 0 && (
                  <div
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 dark:border-slate-700"
                    style={{
                      aspectRatio: `${groupResult.group_image_width} / ${groupResult.group_image_height}`,
                    }}
                  >
                    <div className="relative h-full w-full">
                      <img
                        src={groupPreview}
                        alt="Group photo with detected face locations"
                        className="absolute inset-0 h-full w-full object-contain"
                      />

                      {groupResult.faces.map((face) => {
                        const box = face.bounding_box;

                        return (
                          <div
                            key={face.face_index}
                            title={`Face ${face.face_index}: ${face.similarity_score_pct.toFixed(1)}% match score`}
                            className={`absolute border-2 ${
                              face.is_match
                                ? "border-emerald-400 bg-emerald-400/10"
                                : "border-blue-400/80"
                            }`}
                            style={{
                              left: `${(box.x / groupResult.group_image_width) * 100}%`,
                              top: `${(box.y / groupResult.group_image_height) * 100}%`,
                              width: `${(box.width / groupResult.group_image_width) * 100}%`,
                              height: `${(box.height / groupResult.group_image_height) * 100}%`,
                            }}
                          >
                            <span
                              className={`absolute -top-5 left-0 max-w-[170px] truncate rounded px-1 py-0.5 text-[9px] font-bold text-white ${
                                face.is_match ? "bg-emerald-600" : "bg-blue-700"
                              }`}
                            >
                              #{face.face_index} ·{" "}
                              {face.similarity_score_pct.toFixed(1)}% score
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {groupPreview && groupResult.faces.length > 0 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <i className="size-2 rounded-full bg-emerald-500" />
                      Match met thresholds
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <i className="size-2 rounded-full bg-blue-500" />
                      Detected face below thresholds
                    </span>
                  </div>
                )}

                <div className="space-y-2.5">
                  {groupResult.faces.map((face, rank) => (
                    <article
                      key={face.face_index}
                      className={`rounded-2xl border p-3.5 ${
                        face.is_match
                          ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20"
                          : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950/40"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {rank === 0
                              ? "Closest candidate"
                              : `Face ${face.face_index}`}
                            {" "}· detected face #{face.face_index}
                          </h4>

                          <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                            {face.is_match
                              ? "Within model thresholds"
                              : "Below one or more thresholds"}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-lg font-black tabular-nums text-blue-800 dark:text-blue-200">
                            {face.similarity_score_pct.toFixed(1)}%
                          </p>

                          <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            Match score
                          </p>
                        </div>
                      </div>

                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            face.is_match ? "bg-emerald-500" : "bg-blue-600"
                          }`}
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(100, face.similarity_score_pct)
                            )}%`,
                          }}
                        />
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {groupResult.compared_models.map((model) => (
                          <span
                            key={model}
                            className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[9px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {model}:{" "}
                            {face.model_distances[model]?.toFixed(4)}
                            {" / "}
                            {face.thresholds[model]?.toFixed(4)}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>

                {groupResult.faces.length === 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                    Faces were detected, but were too small or unclear to
                    compare reliably. Try a larger group photo with clearer faces.
                  </div>
                )}

                <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                  The match score is the percentage shown on each face box
                  and result card. {groupResult.score_note} Up to 20 faces
                  are scanned per group photo; green boxes meet the active
                  model thresholds.
                </p>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(360px,.85fr)_minmax(0,1.15fr)]">
          <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Search the enrolled student directory</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Student affairs access only. Search checks enrolled student face templates and returns only threshold-qualified matches.</p>
            </div>
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-slate-950">
              {cameraOpen ? <video ref={videoRef} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" /> : <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-slate-300"><CameraOff size={28} className="text-blue-300" /><p className="mt-2 text-sm font-medium">Camera is closed</p><p className="mt-1 text-xs text-slate-400">Open the camera or upload a clear photo.</p></div>}
            </div>
            <div className="flex gap-2">
              {!cameraOpen ? <button type="button" onClick={() => void openCamera()} disabled={busy} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"><Camera size={15} /> Open camera</button> : <><button type="button" onClick={() => void captureAndCompare()} disabled={busy} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50">{busy ? <LoaderCircle size={15} className="animate-spin" /> : <ScanFace size={15} />} Capture and search</button><button type="button" onClick={closeCamera} disabled={busy} className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200">Close</button></>}
            </div>
            <label htmlFor="student-directory-face" className="block border-t border-slate-100 pt-4 text-xs font-bold text-slate-900 dark:border-slate-700 dark:text-white">Upload student photo</label>
            <input id="student-directory-face" ref={studentFileInputRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => chooseStudentImage(event.target.files?.[0])} className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:file:bg-blue-950 dark:file:text-blue-200" />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">JPEG, PNG, or WebP · up to 6 MB · one clear face</p>
            {studentPreview && <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"><img src={studentPreview} alt="Student face search preview" className="max-h-60 w-full object-contain" /></div>}
            <button type="button" onClick={() => studentImage && void searchStudents(studentImage)} disabled={busy || !studentImage} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">{busy ? <LoaderCircle size={15} className="animate-spin" /> : <UserRoundSearch size={15} />}{busy ? "Searching student records…" : "Search enrolled students"}</button>
            <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">The uploaded image is processed for this search and is not stored as a student photo.</p>
          </section>

          <section aria-live="polite" className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-sm font-bold text-slate-900 dark:text-white">Student search results</h3><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Only results that meet both active model thresholds are shown.</p></div>{studentResult && <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">{studentResult.enrolled_student_count} face profiles searched</span>}</div>
            {busy && <LoadingMessage label="Comparing with enrolled student profiles…" />}
            {!studentResult && !busy && <EmptyMessage icon={<UserRoundSearch size={25} />} title="No student search yet" description="Capture a face or upload a photo, then search the enrolled student directory." />}
            {studentResult && !busy && <div className="mt-4 space-y-3">
              <div className={`rounded-2xl border p-4 ${studentResult.found ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/70 dark:bg-emerald-950/30" : "border-amber-200 bg-amber-50 dark:border-amber-900/70 dark:bg-amber-950/30"}`}>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{studentResult.found ? `${studentResult.matches.length} enrolled student match${studentResult.matches.length === 1 ? "" : "es"} found` : "No enrolled student match found"}</p>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">Searched {studentResult.enrolled_student_count} enrolled face profiles using {studentResult.compared_models.join(" + ")}. {studentResult.score_note}</p>
              </div>
              {studentResult.matches.map((student) => <article key={`${student.roll_no}-${student.email}`} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="text-sm font-bold text-slate-900 dark:text-white">{student.name}</h4><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{student.roll_no || "No roll number"} · {student.major || "Major not set"} · {student.academic_year || "Year not set"}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{student.email}</p></div><div className="text-right"><p className="text-lg font-black text-emerald-700 dark:text-emerald-300">{student.similarity_score_pct.toFixed(1)}%</p><p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Match score</p></div></div><div className="mt-3 flex flex-wrap gap-1.5">{studentResult.compared_models.map((model) => <span key={model} className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[9px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">{model}: {student.model_distances[model]?.toFixed(4)} / {student.thresholds[model]?.toFixed(4)}</span>)}</div></article>)}
            </div>}
          </section>
        </div>
      )}
    </section>
  );
}

function LoadingMessage({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-5 flex min-h-[260px] flex-col items-center justify-center rounded-2xl bg-slate-50 text-center dark:bg-slate-950/50"
    >
      <LoaderCircle
        size={28}
        className="animate-spin text-blue-700 dark:text-blue-300"
      />

      <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
        {label}
      </p>

      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        This may take a few moments.
      </p>
    </div>
  );
}

function EmptyMessage({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mt-5 flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center dark:border-slate-700 dark:bg-slate-950/50">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
        {icon}
      </span>

      <h4 className="mt-4 text-sm font-bold text-slate-900 dark:text-slate-100">
        {title}
      </h4>

      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

function ImageUploadField({
  id,
  title,
  description,
  inputRef,
  previewUrl,
  previewAlt,
  fileName,
  disabled,
  onChange,
  onClear,
}: {
  id: string;
  title: string;
  description: string;
  inputRef: RefObject<HTMLInputElement | null>;
  previewUrl: string;
  previewAlt: string;
  fileName?: string;
  disabled: boolean;
  onChange: (file?: File) => void;
  onClear: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 p-3.5 dark:border-slate-700">
      <label
        htmlFor={id}
        className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100"
      >
        <ImagePlus size={15} className="text-blue-700 dark:text-blue-300" />
        {title}
      </label>

      <p className="mt-1 text-[10px] leading-4 text-slate-500 dark:text-slate-400">
        {description}
      </p>

      <input
        id={id}
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={(event) => onChange(event.target.files?.[0])}
        className="mt-3 block w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[10px] text-slate-700 file:mr-2 file:rounded-lg file:border-0 file:bg-blue-50 file:px-2.5 file:py-1.5 file:text-[10px] file:font-semibold file:text-blue-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:file:bg-blue-950 dark:file:text-blue-200"
      />

      {previewUrl && (
        <div className="relative mt-3 overflow-hidden rounded-xl bg-slate-950">
          <img
            src={previewUrl}
            alt={previewAlt}
            className="max-h-48 w-full object-contain"
          />

          {fileName && (
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-slate-950/75 px-2.5 py-2 text-white">
              <span className="min-w-0 truncate text-[10px]">
                {fileName}
              </span>

              <button
                type="button"
                aria-label={`Clear ${title.toLowerCase()}`}
                onClick={onClear}
                disabled={disabled}
                className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-200 hover:bg-white/10 disabled:opacity-50"
              >
                <X size={13} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
