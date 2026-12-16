
"use client";

import { useEffect, useState } from "react";
import {
  Upload,
  Image as ImageIcon,
  Video,
  Search,
  RotateCcw,
  X,
  FileImage,
  Film,
  CheckCircle2,
  Clock3,
  ScanFace,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";

type Match = {
  timestamp: number;
  face_index: number;
  distance: number;
  distances: Record<string, number>;
  bounding_box: {
    x?: number;
    y?: number;
    w?: number;
    h?: number;
  };
  face_image: string | null;
  status: string;
};

type SearchResult = {
  success: boolean;
  found: boolean;
  message: string;
  model: string[];
  thresholds: Record<string, number>;
  video_duration: number;
  sample_interval_seconds: number;
  sampled_frames: number;
  processed_faces: number;
  match_count: number;
  matches: Match[];
  search_note: string;
};

export default function VideoSearch() {
  const [image, setImage] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);

  const [imagePreview, setImagePreview] = useState("");
  const [videoPreview, setVideoPreview] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);

  // Image preview
  useEffect(() => {
    if (!image) {
      setImagePreview("");
      return;
    }

    const url = URL.createObjectURL(image);
    setImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [image]);

  // Video preview
  useEffect(() => {
    if (!video) {
      setVideoPreview("");
      return;
    }

    const url = URL.createObjectURL(video);
    setVideoPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [video]);

  const handleImageChange = (file: File | null) => {
    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Please select a JPG or PNG image.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setError("Image size must not exceed 8 MB.");
      return;
    }

    setImage(file);
    setResult(null);
    setError("");
  };

  const handleVideoChange = (file: File | null) => {
    if (!file) return;

    if (
      !["video/mp4", "video/quicktime", "video/x-msvideo"].includes(
        file.type
      )
    ) {
      setError("Please select an MP4, MOV or AVI video.");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setError("Video size must not exceed 100 MB.");
      return;
    }

    setVideo(file);
    setResult(null);
    setError("");
  };

  const handleSearch = async () => {
    if (!image || !video) {
      setError("Please upload both a reference image and a video.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();

      formData.append("reference_image", image);
      formData.append("video", video);

      const response = await fetch("/api/face/video-search", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Video search failed.");
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetSearch = () => {
    setImage(null);
    setVideo(null);
    setResult(null);
    setError("");

    const imageInput = document.getElementById(
      "reference-image"
    ) as HTMLInputElement | null;

    const videoInput = document.getElementById(
      "video-file"
    ) as HTMLInputElement | null;

    if (imageInput) imageInput.value = "";
    if (videoInput) videoInput.value = "";
  };

  const formatFileSize = (size: number) => {
    return size < 1024 * 1024
      ? `${(size / 1024).toFixed(0)} KB`
      : `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };
const formatTimestamp = (seconds: number) => {
  const safeSeconds = Number(seconds) || 0;

  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = Math.floor(safeSeconds % 60);

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
};
  return (
    <div className="min-h-full space-y-7 p-5 sm:p-7 lg:p-8">

      {/* Page Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <ScanFace size={19} />
            </span>

            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
              FaceBridge · Video Analysis
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Video Search
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Find a person in a video by comparing faces with a
            reference image.
          </p>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
          <Sparkles size={14} />
          AI-powered search
        </div>
      </div>

      {/* Upload Cards */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* Reference Image Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <ImageIcon size={20} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Reference Image
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Upload a person's photo
                </p>
              </div>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              JPG / PNG
            </span>
          </div>

          <div className="space-y-4 p-5 sm:p-6">

            {/* Image Preview */}
            <div className="relative flex min-h-250px items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">

              {imagePreview ? (
                <>
                  <img
                    src={imagePreview}
                    alt="Reference image preview"
                    className="max-h-280px w-full rounded-lg object-contain"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setImage(null);
                      setResult(null);
                    }}
                    className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-white text-slate-600 shadow-md transition hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove image"
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <div className="text-center">
                  <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                    <FileImage size={30} />
                  </div>

                  <p className="text-sm font-semibold text-slate-700">
                    No image selected
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Choose a clear face photo to start
                  </p>
                </div>
              )}

            </div>

            {/* Image File Information */}
            {image && (
              <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600">
                  <ImageIcon size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-700">
                    {image.name}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {formatFileSize(image.size)}
                  </p>
                </div>

                <CheckCircle2 size={17} className="shrink-0 text-blue-600" />
              </div>
            )}

            {/* Image Upload Button */}
            <label
              htmlFor="reference-image"
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white text-sm font-semibold text-blue-700 transition hover:border-blue-400 hover:bg-blue-50"
            >
              <Upload size={17} />
              {image ? "Change Image" : "Choose Reference Image"}

              <input
                id="reference-image"
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) =>
                  handleImageChange(e.target.files?.[0] || null)
                }
              />
            </label>

            <p className="text-center text-[11px] text-slate-400">
              Maximum file size: 8 MB
            </p>

          </div>
        </section>

        {/* Video Upload Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Video size={20} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Video File
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Upload a video for analysis
                </p>
              </div>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              MP4 / MOV / AVI
            </span>
          </div>

          <div className="space-y-4 p-5 sm:p-6">

            {/* Video Preview */}
            <div className="relative flex min-h-250px items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">

              {videoPreview ? (
                <>
                  <video
                    src={videoPreview}
                    controls
                    className="max-h-280px w-full rounded-lg bg-black object-contain"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setVideo(null);
                      setResult(null);
                    }}
                    className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-white text-slate-600 shadow-md transition hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove video"
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <div className="text-center">
                  <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
                    <Film size={30} />
                  </div>

                  <p className="text-sm font-semibold text-slate-700">
                    No video selected
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Choose a video to search for a person
                  </p>
                </div>
              )}

            </div>

            {/* Video File Information */}
            {video && (
              <div className="flex items-center gap-3 rounded-xl border border-violet-100 bg-violet-50/60 p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-violet-600">
                  <Video size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-700">
                    {video.name}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {formatFileSize(video.size)}
                  </p>
                </div>

                <CheckCircle2 size={17} className="shrink-0 text-violet-600" />
              </div>
            )}

            {/* Video Upload Button */}
            <label
              htmlFor="video-file"
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white text-sm font-semibold text-violet-700 transition hover:border-violet-400 hover:bg-violet-50"
            >
              <Upload size={17} />
              {video ? "Change Video" : "Choose Video File"}

              <input
                id="video-file"
                type="file"
                accept="video/mp4,video/quicktime,video/x-msvideo"
                className="hidden"
                onChange={(e) =>
                  handleVideoChange(e.target.files?.[0] || null)
                }
              />
            </label>

            <p className="text-center text-[11px] text-slate-400">
              Maximum 100 MB · 120 seconds
            </p>

          </div>
        </section>
      </div>

      {/* Search Actions */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">

        <div>
          <p className="text-sm font-bold text-slate-800">
            Ready to search?
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {!image || !video
              ? "Please select both files before starting."
              : "Both files are ready for face comparison."}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">

          <button
            type="button"
            onClick={resetSearch}
            disabled={loading || (!image && !video && !result && !error)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            type="button"
            onClick={handleSearch}
            disabled={!image || !video || loading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search size={17} />
                Search Person
              </>
            )}
          </button>

        </div>
      </section>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
            <Loader2 size={23} className="animate-spin" />
          </div>

          <div>
            <p className="text-sm font-bold text-blue-900">
              Processing video...
            </p>
            <p className="mt-1 text-xs leading-5 text-blue-700">
              Detecting faces and comparing facial embeddings.
              Please wait while the analysis is running.
            </p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle size={19} className="mt-0.5 shrink-0 text-red-600" />

          <div>
            <p className="text-sm font-semibold text-red-800">
              Something went wrong
            </p>
            <p className="mt-1 text-sm text-red-600">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* Search Results */}
    
{result && (
  <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

    {/* Result Header */}
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          {result.found ? (
            <CheckCircle2 className="text-emerald-600" size={22} />
          ) : (
            <AlertCircle className="text-amber-500" size={22} />
          )}

          <h2 className="text-lg font-bold text-slate-900">
            Video Search Results
          </h2>
        </div>

        <p className="mt-1 text-sm text-slate-500">
          {result.found
            ? `We found ${result.match_count} potential matching appearances in your video.`
            : "No potential matching faces were found in the sampled frames."}
        </p>
      </div>

      <span
        className={`w-fit rounded-full px-4 py-2 text-xs font-semibold ${
          result.found
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
        }`}
      >
        {result.found ? "Potential Match Found" : "No Match Found"}
      </span>
    </div>

    {/* Statistics */}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[
        {
          label: "Potential Matches",
          value: result.match_count,
          icon: CheckCircle2,
          color: "blue",
        },
        {
          label: "Frames Checked",
          value: result.sampled_frames,
          icon: Film,
          color: "violet",
        },
        {
          label: "Faces Detected",
          value: result.processed_faces,
          icon: ScanFace,
          color: "emerald",
        },
        {
          label: "Video Duration",
          value: `${Number(result.video_duration ?? 0).toFixed(1)}s`,
          icon: Clock3,
          color: "amber",
        },
      ].map((item) => {
        const Icon = item.icon;
        const colors: Record<string, string> = {
          blue: "bg-blue-50 text-blue-600",
          violet: "bg-violet-50 text-violet-600",
          emerald: "bg-emerald-50 text-emerald-600",
          amber: "bg-amber-50 text-amber-600",
        };
        return (
          <div
            key={item.label}
            className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                {item.label}
              </p>

              <span
                className={`flex size-8 items-center justify-center rounded-lg ${colors[item.color]}`}
              >
                <Icon size={16} />
              </span>
            </div>

            <p className="mt-3 text-2xl font-bold text-slate-900">
              {item.value}
            </p>
          </div>
        );
      })}
    </div>

    {/* Matching Faces */}
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-slate-900">
          Matching Appearances
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          Faces that passed the configured model thresholds.
        </p>
      </div>

      {result.matches.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
          <ScanFace size={32} className="mx-auto text-slate-400" />

          <p className="mt-3 text-sm font-semibold text-slate-700">
            No matching face found
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Try another reference image or video.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {result.matches.map((match, index) => (
            <div
              key={`${match.timestamp}-${index}`}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-300 hover:shadow-md"
            >
              {/* Matched Face Image */}
              <div className="flex h-52 items-center justify-center bg-slate-100 p-3">
                {match.face_image ? (
                  <img
                    src={match.face_image}
                    alt={`Matched face at ${formatTimestamp(match.timestamp)}`}
                    className="h-full w-full rounded-lg object-contain"
                  />
                ) : (
                  <div className="text-center text-slate-400">
                    <ScanFace size={35} className="mx-auto" />
                    <p className="mt-2 text-xs">
                      Face preview unavailable
                    </p>
                  </div>
                )}
              </div>

              {/* Match Information */}
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      Appearance {index + 1}
                    </p>

                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {formatTimestamp(match.timestamp)}
                    </p>
                  </div>

                  <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                    Potential Match
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Face Distance
                  </p>

                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {Number(match.distance ?? 0).toFixed(5)}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    Lower distance means the compared face embeddings
                    are closer.
                  </p>
                </div>

                {/* Individual Model Distances */}
                {match.distances && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-600">
                      Model Comparison
                    </p>

                    {Object.entries(match.distances).map(
                      ([modelName, distance]) => (
                        <div
                          key={modelName}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="text-slate-500">
                            {modelName}
                          </span>

                          <span className="font-semibold text-slate-700">
                            {Number(distance).toFixed(5)}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                )}

                <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <p>
                    <span className="font-medium">Face in frame:</span>{" "}
                    {match.face_index + 1}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>

    {/* Analysis Information */}
    {result.found && (
    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
      <p className="text-sm font-semibold text-blue-900">
        How to understand these results
      </p>

      <ul className="mt-2 space-y-1 text-xs leading-5 text-blue-800">
        <li>
          • The displayed image is the detected face crop from the video.
        </li>
        <li>
          • The timestamp shows when the potential match was detected.
        </li>
        <li>
          • A lower distance indicates a closer embedding comparison.
        </li>
        <li>
          • Potential matches are not confirmation of a person's identity.
        </li>
      </ul>
    </div>
)}
    <p className="text-xs leading-5 text-amber-700">
      {result.search_note}
    </p>

  </section>
)}

      {/* Footer Note */}
      {!result && !loading && (
        <p className="text-center text-[11px] leading-5 text-slate-400">
          FaceBridge uses facial embeddings to compare a reference
          image against faces detected in sampled video frames.
        </p>
      )}

    </div>
  );
}
