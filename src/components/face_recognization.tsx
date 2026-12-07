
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
  RefreshCw,
  ScanFace,
  Sparkles,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";

type EmotionResult = {
  success: boolean;
  age: number;
  dominant_emotion: string;
  emotions: Record<string, number>;
  face_confidence: number;
};

const emotionList = [
  {
    key: "happy",
    label: "Happy",
    emoji: "😊",
    color: "bg-amber-400",
    bg: "bg-amber-50",
    text: "text-amber-700",
  },
  {
    key: "sad",
    label: "Sad",
    emoji: "😢",
    color: "bg-blue-400",
    bg: "bg-blue-50",
    text: "text-blue-700",
  },
  {
    key: "angry",
    label: "Angry",
    emoji: "😠",
    color: "bg-rose-500",
    bg: "bg-rose-50",
    text: "text-rose-700",
  },
  {
    key: "fear",
    label: "Fear",
    emoji: "😨",
    color: "bg-purple-400",
    bg: "bg-purple-50",
    text: "text-purple-700",
  },
  {
    key: "surprise",
    label: "Surprise",
    emoji: "😲",
    color: "bg-orange-400",
    bg: "bg-orange-50",
    text: "text-orange-700",
  },
  {
    key: "disgust",
    label: "Disgust",
    emoji: "🤢",
    color: "bg-green-500",
    bg: "bg-green-50",
    text: "text-green-700",
  },
  {
    key: "neutral",
    label: "Neutral",
    emoji: "😐",
    color: "bg-slate-400",
    bg: "bg-slate-100",
    text: "text-slate-700",
  },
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

  // Generate uploaded image preview
  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const imageUrl = URL.createObjectURL(selectedImage);

    setImagePreview(imageUrl);

    return () => {
      URL.revokeObjectURL(imageUrl);
    };
  }, [selectedImage]);

  // Attach camera stream
  useEffect(() => {
    if (!cameraReady || !videoRef.current || !streamRef.current) {
      return;
    }

    videoRef.current.srcObject = streamRef.current;

    videoRef.current.play().catch(() => {
      setError("Unable to play camera preview. Please try again.");
    });
  }, [cameraReady]);

  // Stop camera when component unmounts
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // Start camera
  async function startCamera() {
    setError("");
    setSuccess("");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera is unavailable. Please use localhost or HTTPS."
        );
      }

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
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not start the camera."
      );
    }
  }

  // Stop camera
  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());

    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
  }

  // Capture camera frame
  async function captureFrame(): Promise<Blob> {
    const video = videoRef.current;

    if (
      !video ||
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
      !video.videoWidth
    ) {
      throw new Error("Camera preview is not ready. Please wait.");
    }

    const canvas = document.createElement("canvas");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not capture camera image.");
    }

    // Mirror captured image
    context.translate(canvas.width, 0);
    context.scale(-1, 1);

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Could not encode camera image."));
          }
        },
        "image/jpeg",
        0.9
      );
    });
  }

  // Handle uploaded image
  function handleImageChange(file: File | null) {
    if (!file) return;

    setError("");
    setSuccess("");
    setResult(null);

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10MB.");
      return;
    }

    setSelectedImage(file);
  }

  // Shared emotion analysis function
  async function runEmotionAnalysis(
    getImage: () => Promise<Blob>,
    filename: string
  ) {
    if (loading) return;

    setLoading(true);
    setError("");
    setSuccess("");
    setResult(null);

    try {
      const image = await getImage();

      const formData = new FormData();

      formData.append("file", image, filename);

      const response = await fetch("/api/face/emotion", {
        method: "POST",
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || "Emotion analysis failed."
        );
      }

      if (
        !data.success ||
        !data.emotions ||
        !data.dominant_emotion
      ) {
        throw new Error("Invalid emotion analysis response.");
      }

      setResult(data as EmotionResult);
      setSuccess("Emotion analysis completed successfully.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong during analysis."
      );
    } finally {
      setLoading(false);
    }
  }

  // Analyze camera image
  async function analyzeEmotion() {
    await runEmotionAnalysis(
      () => captureFrame(),
      "emotion.jpg"
    );
  }

  // Analyze uploaded image
  async function analyzeUploadedImage() {
    if (!selectedImage) {
      setError("Please upload an image first.");
      return;
    }

    await runEmotionAnalysis(
      () => Promise.resolve(selectedImage),
      selectedImage.name
    );
  }

  // Remove uploaded image
  function removeImage() {
    setSelectedImage(null);
    setResult(null);
    setError("");
    setSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  const dominant = result?.dominant_emotion.toLowerCase();

  const dominantStyle = emotionList.find(
    (emotion) => emotion.key === dominant
  );

  return (
    <section className="mx-auto max-w-[1200px] space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2">
          <span className="size-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-emerald-700">
            DeepFace Powered
          </span>
        </div>

      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-[1.05fr_.95fr]">

        {/* Camera and Upload Card */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">

            <div className="flex items-center gap-2">
              <Camera size={18} className="text-blue-600" />
              <h2 className="text-sm font-bold text-slate-800">
                Camera Preview
              </h2>
            </div>

            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Live Capture
            </span>

          </div>

          <div className="p-4 sm:p-5">

            {/* Camera Preview */}
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#091729]">

              {cameraReady ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full -scale-x-100 object-cover"
                  />

                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-[75%] w-[48%] max-w-[220px] rounded-[48%] border-2 border-dashed border-blue-300/80 shadow-[0_0_30px_rgba(59,130,246,0.2)]" />
                  </div>

                  <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
                    <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
                    CAMERA ACTIVE
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center text-white">

                  <div className="flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                    <CameraOff size={27} className="text-blue-200" />
                  </div>

                  <p className="mt-4 text-sm font-semibold">
                    Camera is not connected
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Start your camera to analyze facial expressions.
                  </p>

                </div>
              )}

            </div>

            {/* Camera Controls */}
            <div className="mt-4 flex flex-wrap gap-2">

              {!cameraReady ? (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800"
                >
                  <Camera size={16} />
                  Start Camera
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void analyzeEmotion()}
                    disabled={loading}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <LoaderCircle size={16} className="animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <ScanFace size={16} />
                        Analyze Emotion
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={stopCamera}
                    disabled={loading}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <CameraOff size={15} />
                    Stop
                  </button>
                </>
              )}

            </div>

            {/* Image Upload Section */}
            <div className="mt-6 border-t border-slate-100 pt-5">

              <div className="mb-3">
                <div className="flex items-center gap-2">
                  <ImagePlus size={18} className="text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Upload an Image
                  </h3>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Select an image from your device for emotion analysis.
                </p>
              </div>

              {/* File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                id="emotion-image-upload"
                onChange={(e) =>
                  handleImageChange(e.target.files?.[0] ?? null)
                }
              />

              {!imagePreview ? (
                <label
                  htmlFor="emotion-image-upload"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-blue-400 hover:bg-blue-50"
                >
                  <div className="flex size-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                    <Upload size={23} />
                  </div>

                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    Click to upload image
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    JPG, PNG, WEBP (Maximum 10MB)
                  </p>
                </label>
              ) : (
                <div className="space-y-3">

                  {/* Image Preview */}
                  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">

                    <img
                      src={imagePreview}
                      alt="Uploaded face preview"
                      className="max-h-[280px] w-full object-contain"
                    />

                    <button
                      type="button"
                      onClick={removeImage}
                      disabled={loading}
                      aria-label="Remove image"
                      className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 disabled:opacity-50"
                    >
                      <X size={16} />
                    </button>

                  </div>

                  <p className="truncate text-xs font-medium text-slate-600">
                    Selected: {selectedImage?.name}
                  </p>

                  <div className="flex gap-2">

                    <button
                      type="button"
                      onClick={() => void analyzeUploadedImage()}
                      disabled={loading}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <LoaderCircle size={16} className="animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <ScanFace size={16} />
                          Analyze Image
                        </>
                      )}
                    </button>

                    <label
                      htmlFor="emotion-image-upload"
                      className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 ${
                        loading ? "pointer-events-none opacity-50" : ""
                      }`}
                    >
                      <Upload size={15} />
                      Change
                    </label>

                  </div>

                </div>
              )}

            </div>

            {/* Information */}
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 px-3.5 py-3">
              <Activity size={16} className="mt-0.5 shrink-0 text-blue-600" />
              <p className="text-[11px] leading-5 text-blue-800">
                Keep your face centered, look toward the camera,
                or upload a clear face image with sufficient lighting.
              </p>
            </div>

          </div>
        </div>

        {/* Results */}
        <div className="space-y-5">

          {/* Dominant Emotion */}
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
              <TrendingUp size={18} className="text-blue-600" />
              <h2 className="text-sm font-bold text-slate-800">
                Analysis Results
              </h2>
            </div>

            <div className="p-5">

              {result && dominantStyle ? (
                <div className={`rounded-2xl ${dominantStyle.bg} p-6 text-center`}>

                  <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Dominant Emotion
                  </p>

                  <div className="my-3 text-6xl">
                    {dominantStyle.emoji}
                  </div>

                  <h3 className="text-2xl font-bold capitalize text-slate-900">
                    {dominant}
                  </h3>

                  <p className={`mt-1 text-xs font-medium ${dominantStyle.text}`}>
                    Highest estimated emotion score
                  </p>

                  <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2">
                    <CheckCircle2 size={14} className="text-emerald-600" />

                    <span className="text-xs font-bold text-slate-700">
                      {result.emotions[dominant!]?.toFixed(2)}%
                    </span>
                  </div>

                </div>
              ) : (
                <div className="flex min-h-[215px] flex-col items-center justify-center rounded-2xl bg-slate-50 text-center">

                  <div className="flex size-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                    <ScanFace size={25} />
                  </div>

                  <p className="mt-4 text-sm font-bold text-slate-700">
                    No analysis yet
                  </p>

                  <p className="mt-1 max-w-[230px] text-xs leading-5 text-slate-400">
                    Start your camera or upload an image to see results.
                  </p>

                </div>
              )}

            </div>
          </div>

          {/* Emotion Breakdown */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Emotion Breakdown
                </h2>

                <p className="mt-1 text-[11px] text-slate-400">
                  Seven estimated emotion scores
                </p>
              </div>

              <Activity size={19} className="text-blue-500" />
            </div>

            <div className="space-y-4">

              {emotionList.map((emotion) => {
                const score = result?.emotions[emotion.key] ?? 0;

                return (
                  <div key={emotion.key}>

                    <div className="mb-1.5 flex items-center justify-between">

                      <div className="flex items-center gap-2">
                        <span className="text-lg">
                          {emotion.emoji}
                        </span>

                        <span className="text-xs font-semibold text-slate-700">
                          {emotion.label}
                        </span>
                      </div>

                      <span className="font-mono text-xs font-bold text-slate-600">
                        {result ? `${score.toFixed(2)}%` : "--"}
                      </span>

                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${emotion.color} transition-all duration-700`}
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

          {/* Face Confidence */}
          {result && (
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Face Detection Confidence
                </p>

                <p className="mt-1 text-[10px] text-slate-400">
                  Confidence of face detection
                </p>
              </div>

              <span className="text-xl font-bold text-blue-600">
                {result.face_confidence.toFixed(2)}%
              </span>

            </div>
          )}

          {/* Analyze Again */}
          {result && cameraReady && (
            <button
              type="button"
              onClick={() => void analyzeEmotion()}
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
            >
              <RefreshCw size={15} />
              Analyze Again
            </button>
          )}

          {result && selectedImage && (
            <button
              type="button"
              onClick={() => void analyzeUploadedImage()}
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
            >
              <RefreshCw size={15} />
              Analyze Uploaded Image Again
            </button>
          )}

        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Success */}
      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-700"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* Information */}
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">

        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-blue-500" />
          <p className="text-xs font-bold text-slate-700">
            Powered by DeepFace
          </p>
        </div>

        <p className="mt-2 text-[11px] leading-5 text-slate-500">
          Emotion scores are AI-estimated facial expression patterns.
          They do not necessarily represent a person's actual feelings.
          Camera images and uploaded images are processed for analysis
          and are not saved by this component.
        </p>

      </div>

    </section>
  );
}
