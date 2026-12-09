
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  ImagePlus,
  LoaderCircle,
  ScanFace,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

type FaceResult = {
  face_index: number;
  age: number | null;
  dominant_emotion: string;
  emotions: Record<string, number>;
  bounding_box: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  face_confidence: number | null;
  gender: string | null;
  race_ethnicity: string | null;
  profile_data_source: string;
};

type EmotionResult = {
  success: boolean;
  face_count: number;
  faces: FaceResult[];
};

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
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [result, setResult] = useState<EmotionResult | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [profiles, setProfiles] = useState<
    Record<number, { gender: string; race_ethnicity: string }>
  >({});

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
    if (cameraReady && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {
        setError("Unable to play camera preview.");
      });
    }
  }, [cameraReady]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startCamera() {
    setError("");
    setSuccess("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      setCameraReady(true);
    } catch {
      setError("Could not start camera. Please check camera permissions.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
  }

  async function captureFrame(): Promise<Blob> {
    const video = videoRef.current;

    if (!video || !video.videoWidth) {
      throw new Error("Camera preview is not ready.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not capture image.");
    }

    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0);

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not encode image."));
        },
        "image/jpeg",
        0.9
      );
    });
  }

  function handleImageChange(file: File | null) {
    if (!file) return;

    setError("");
    setSuccess("");
    setResult(null);
    setProfiles({});

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be less than 10MB.");
      return;
    }

    setSelectedImage(file);
  }

  async function runAnalysis(image: Blob, filename: string) {
    if (loading) return;

    setLoading(true);
    setError("");
    setSuccess("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", image, filename);

      const response = await fetch("/api/face/emotion", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || "Face analysis failed."
        );
      }

      if (
        !data.success ||
        !Array.isArray(data.faces) ||
        typeof data.face_count !== "number"
      ) {
        throw new Error("Invalid multiple-face API response.");
      }

      const detectedFaces = data.faces as FaceResult[];
      setResult({ success: true, face_count: detectedFaces.length, faces: detectedFaces });
      setProfiles({});
      setSuccess(`Successfully detected ${detectedFaces.length} face(s).`);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Analysis failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function analyzeCamera() {
    try {
      const image = await captureFrame();
      await runAnalysis(image, "camera.jpg");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Camera capture failed."
      );
    }
  }

  async function analyzeUpload() {
    if (!selectedImage) {
      setError("Please upload an image first.");
      return;
    }

    await runAnalysis(selectedImage, selectedImage.name);
  }

  async function saveProfiles() {
    if (!result) return;

    const image = selectedImage ?? await captureFrame();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append(
        "file",
        image,
        selectedImage?.name ?? "camera.jpg"
      );

      formData.append(
        "profiles",
        JSON.stringify(
          result.faces.map((face) => ({
            face_index: face.face_index,
            gender: profiles[face.face_index]?.gender || null,
            race_ethnicity:
              profiles[face.face_index]?.race_ethnicity || null,
          }))
        )
      );

      const response = await fetch("/api/face/emotion", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success || !Array.isArray(data.faces)) {
        throw new Error(data.error || data.detail || "Profile update failed.");
      }

      setResult(data as EmotionResult);
      setSuccess("Profile information applied successfully.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Profile update failed."
      );
    } finally {
      setLoading(false);
    }
  }

  function updateProfile(
    index: number,
    field: "gender" | "race_ethnicity",
    value: string
  ) {
    setProfiles((previous) => ({
      ...previous,
      [index]: {
        gender: previous[index]?.gender ?? "",
        race_ethnicity: previous[index]?.race_ethnicity ?? "",
        [field]: value,
      },
    }));
  }

  function removeImage() {
    setSelectedImage(null);
    setResult(null);
    setProfiles({});
    setError("");
    setSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  return (
    <section className="mx-auto max-w-[1200px] space-y-6">
      <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 w-fit">
        <span className="size-2 rounded-full bg-emerald-500" />
        <span className="text-xs font-semibold text-emerald-700">
          DeepFace Powered · Multi-Face Analysis
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_.95fr]">
        {/* Camera and Upload */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Camera size={18} className="text-blue-600" />
              Camera Preview
            </h2>
          </div>

          <div className="p-4 sm:p-5">
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#091729]">
              {cameraReady ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full -scale-x-100 object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                  <CameraOff size={32} className="text-blue-200" />
                  <p className="mt-3 text-sm">Camera is not connected</p>
                </div>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              {!cameraReady ? (
                <button
                  onClick={() => void startCamera()}
                  className="h-11 flex-1 rounded-xl bg-blue-700 text-xs font-bold text-white"
                >
                  <Camera size={15} className="mr-2 inline" />
                  Start Camera
                </button>
              ) : (
                <>
                  <button
                    onClick={() => void analyzeCamera()}
                    disabled={loading}
                    className="h-11 flex-1 rounded-xl bg-blue-700 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {loading ? "Analyzing..." : "Analyze Faces"}
                  </button>
                  <button
                    onClick={stopCamera}
                    disabled={loading}
                    className="rounded-xl border px-4 text-xs"
                  >
                    Stop
                  </button>
                </>
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <ImagePlus size={18} className="text-blue-600" />
                Upload an Image
              </h3>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="mt-3 block w-full text-xs"
                onChange={(e) =>
                  handleImageChange(e.target.files?.[0] ?? null)
                }
              />

              {imagePreview && (
                <div className="mt-4 space-y-3">
                  <img
                    src={imagePreview}
                    alt="Uploaded image"
                    className="max-h-[280px] w-full rounded-xl object-contain"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => void analyzeUpload()}
                      disabled={loading}
                      className="h-11 flex-1 rounded-xl bg-blue-700 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {loading ? "Analyzing..." : "Analyze Image"}
                    </button>
                    <button
                      onClick={removeImage}
                      disabled={loading}
                      className="rounded-xl border px-4"
                      aria-label="Remove image"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">
                Analysis Results
              </h2>
              {result && (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {result.faces.length} Faces
                </span>
              )}
            </div>

            {!result ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl bg-slate-50 text-center">
                <ScanFace size={32} className="text-blue-500" />
                <p className="mt-3 text-sm font-bold text-slate-700">
                  No analysis yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Capture or upload an image.
                </p>
              </div>
            ) : result.faces.length === 0 ? (
              <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                No faces were detected.
              </p>
            ) : (
              <div className="space-y-5">
                {result.faces.map((face) => {
                  const dominant = emotions.find(
                    (item) =>
                      item.key === face.dominant_emotion.toLowerCase()
                  );

                  return (
                    <div
                      key={face.face_index}
                      className="space-y-4 rounded-2xl border border-slate-200 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-800">
                          Face {face.face_index + 1}
                        </h3>
                        <span className="text-xs text-slate-500">
                          {face.face_confidence == null
                            ? "Confidence unavailable"
                            : `${(face.face_confidence * 100).toFixed(1)}% confidence`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-blue-50 p-3">
                          <p className="text-xs text-slate-500">Estimated Age</p>
                          <p className="mt-1 text-xl font-bold text-blue-700">
                            {face.age ?? "Unavailable"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-amber-50 p-3">
                          <p className="text-xs text-slate-500">
                            Dominant Emotion
                          </p>
                          <p className="mt-1 font-bold text-amber-700">
                            {dominant?.emoji ?? "🙂"}{" "}
                            {face.dominant_emotion}
                          </p>
                        </div>
                      </div>

                      <div>
                        <h4 className="mb-2 text-xs font-bold text-slate-700">
                          Emotion Breakdown
                        </h4>
                        <div className="space-y-3">
                          {emotions.map((emotion) => {
                            const score = face.emotions[emotion.key] ?? 0;

                            return (
                              <div key={emotion.key}>
                                <div className="mb-1 flex justify-between text-xs">
                                  <span>
                                    {emotion.emoji} {emotion.label}
                                  </span>
                                  <span className="font-semibold">
                                    {score.toFixed(2)}%
                                  </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={`h-full rounded-full ${emotion.color}`}
                                    style={{
                                      width: `${Math.min(100, Math.max(0, score))}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-3">
                        <h4 className="mb-2 text-xs font-bold text-slate-700">
                          Bounding Box
                        </h4>
                        <p className="text-xs text-slate-600">
                          X: {face.bounding_box.x} · Y: {face.bounding_box.y}
                        </p>
                        <p className="text-xs text-slate-600">
                          Width: {face.bounding_box.width} · Height:{" "}
                          {face.bounding_box.height}
                        </p>
                      </div>

                      <div className="space-y-3 rounded-xl border border-slate-200 p-3">
                        <h4 className="text-xs font-bold text-slate-700">
                          Profile Information
                        </h4>

                        <label className="block text-xs font-medium text-slate-600">
                          Gender (self-reported)
                          <select
                            value={profiles[face.face_index]?.gender ?? face.gender ?? ""}
                            onChange={(e) =>
                              updateProfile(face.face_index, "gender", e.target.value)
                            }
                            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3"
                          >
                            <option value="">Not provided</option>
                            <option value="Female">Female</option>
                            <option value="Male">Male</option>
                            <option value="Non-binary">Non-binary</option>
                            <option value="Prefer not to say">Prefer not to say</option>
                            <option value="Other">Other</option>
                          </select>
                        </label>

                        <label className="block text-xs font-medium text-slate-600">
                          Race / Ethnicity (self-reported)
                          <input
                            value={
                              profiles[face.face_index]?.race_ethnicity ??
                              face.race_ethnicity ??
                              ""
                            }
                            onChange={(e) =>
                              updateProfile(
                                face.face_index,
                                "race_ethnicity",
                                e.target.value
                              )
                            }
                            placeholder="Enter user-provided information"
                            className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}

                <button
                  onClick={() => void saveProfiles()}
                  disabled={loading}
                  className="h-11 w-full rounded-xl bg-blue-700 text-xs font-bold text-white disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Apply Profile Information"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700"
        >
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-700"
        >
          <CheckCircle2 size={16} />
          {success}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <Sparkles size={16} className="text-blue-500" />
          DeepFace Multiple-Face Analysis
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Age and emotion are AI estimates, not verified personal attributes.
          Gender and race/ethnicity are supplied profile information and are
          not inferred from facial appearance. Emotion estimates do not
          necessarily represent a person's actual feelings.
        </p>
      </div>
    </section>
  );
}
