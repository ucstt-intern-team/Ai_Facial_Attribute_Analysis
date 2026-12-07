"use client";

import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { ImagePlus, LoaderCircle, Move, UserRound, ZoomIn } from "lucide-react";
import type { AppRole } from "@/types";
import { Avatar } from "@/components/ui";

const CROP_OUTPUT_SIZE = 512;
const MAX_SOURCE_SIZE = 15 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Props = {
  displayName: string;
  email: string;
  role: AppRole;
  avatarUrl: string | null;
  busy: boolean;
  onCancel: () => void;
  onSave: (name: string, avatar: File | null) => Promise<boolean>;
};

type Dimensions = { width: number; height: number };
type CropRect = { left: number; top: number; size: number };
type CropHandle = "nw" | "ne" | "sw" | "se";
type DragStart = { pointerX: number; pointerY: number; crop: CropRect; mode: "move" | "resize"; handle: CropHandle | null };

export default function ProfileEditor({ displayName, email, role, avatarUrl, busy, onCancel, onSave }: Props) {
  const [name, setName] = useState(displayName);
  const [nameTouched, setNameTouched] = useState(false);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<Dimensions | null>(null);
  const [viewportSize, setViewportSize] = useState(280);
  const [zoom, setZoom] = useState(1);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [error, setError] = useState("");
  const viewportRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragStartRef = useRef<DragStart | null>(null);

  const nameError = nameTouched
    ? !name.trim()
      ? "Enter your display name."
      : name.trim().length > 100
        ? "Your display name must be 100 characters or fewer."
        : ""
    : "";

  useEffect(() => {
    if (!sourceUrl) return;
    return () => URL.revokeObjectURL(sourceUrl);
  }, [sourceUrl]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      setViewportSize(Math.max(1, entry.contentRect.width));
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [sourceUrl]);

  useEffect(() => {
    if (!dimensions) return;
    setCropRect((current) => {
      if (current) return clampCropRect(current, zoom);
      const bounds = imageBounds(zoom);
      const size = Math.min(bounds.width, bounds.height) * 0.72;
      return { left: bounds.left + (bounds.width - size) / 2, top: bounds.top + (bounds.height - size) / 2, size };
    });
  }, [dimensions, viewportSize, zoom]);

  function selectPhoto(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > MAX_SOURCE_SIZE) {
      setError("Choose an image smaller than 15 MB.");
      return;
    }
    setDimensions(null);
    setZoom(1);
    setCropRect(null);
    setSourceUrl(URL.createObjectURL(file));
  }

  function imageBounds(nextZoom = zoom) {
    if (!dimensions) return { left: 0, top: 0, right: viewportSize, bottom: viewportSize, width: viewportSize, height: viewportSize, scale: 1, imageLeft: 0, imageTop: 0 };
    const scale = Math.min(viewportSize / dimensions.width, viewportSize / dimensions.height) * nextZoom;
    const width = dimensions.width * scale;
    const height = dimensions.height * scale;
    const imageLeft = (viewportSize - width) / 2;
    const imageTop = (viewportSize - height) / 2;
    const left = Math.max(0, imageLeft);
    const top = Math.max(0, imageTop);
    const right = Math.min(viewportSize, imageLeft + width);
    const bottom = Math.min(viewportSize, imageTop + height);
    return { left, top, right, bottom, width: right - left, height: bottom - top, scale, imageLeft, imageTop };
  }

  function clampCropRect(crop: CropRect, nextZoom = zoom): CropRect {
    const bounds = imageBounds(nextZoom);
    const size = Math.min(crop.size, bounds.width, bounds.height);
    return {
      left: Math.min(bounds.right - size, Math.max(bounds.left, crop.left)),
      top: Math.min(bounds.bottom - size, Math.max(bounds.top, crop.top)),
      size,
    };
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!dimensions || !cropRect || busy) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const handleElement = (event.target as HTMLElement).closest<HTMLElement>("[data-crop-handle]");
    const handle = handleElement?.dataset.cropHandle as CropHandle | undefined;
    dragStartRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      crop: cropRect,
      mode: handle ? "resize" : "move",
      handle: handle ?? null,
    };
    event.preventDefault();
  }

  function moveCrop(event: PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start) return;
    const bounds = imageBounds();
    const deltaX = event.clientX - start.pointerX;
    const deltaY = event.clientY - start.pointerY;
    if (start.mode === "move") {
      setCropRect(clampCropRect({ ...start.crop, left: start.crop.left + deltaX, top: start.crop.top + deltaY }));
      return;
    }

    const handle = start.handle || "se";
    const signX = handle.includes("e") ? 1 : -1;
    const signY = handle.includes("s") ? 1 : -1;
    const anchorX = signX > 0 ? start.crop.left : start.crop.left + start.crop.size;
    const anchorY = signY > 0 ? start.crop.top : start.crop.top + start.crop.size;
    const maxWidth = signX > 0 ? bounds.right - anchorX : anchorX - bounds.left;
    const maxHeight = signY > 0 ? bounds.bottom - anchorY : anchorY - bounds.top;
    const maxSize = Math.max(1, Math.min(maxWidth, maxHeight));
    const nextSize = Math.min(maxSize, Math.max(Math.min(56, maxSize), start.crop.size + (deltaX * signX + deltaY * signY) / 2));
    setCropRect({
      left: signX > 0 ? anchorX : anchorX - nextSize,
      top: signY > 0 ? anchorY : anchorY - nextSize,
      size: nextSize,
    });
  }

  function finishDrag() {
    dragStartRef.current = null;
  }

  async function createCroppedAvatar(): Promise<File | null> {
    const image = imageRef.current;
    if (!sourceUrl) return null;
    if (!image || !dimensions || !image.complete || !cropRect) throw new Error("Choose a photo and position the crop frame before saving.");

    const bounds = imageBounds();
    const cropSide = cropRect.size / bounds.scale;
    const sourceX = (cropRect.left - bounds.imageLeft) / bounds.scale;
    const sourceY = (cropRect.top - bounds.imageTop) / bounds.scale;
    const canvas = document.createElement("canvas");
    canvas.width = CROP_OUTPUT_SIZE;
    canvas.height = CROP_OUTPUT_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not crop this image. Try another photo.");
    context.drawImage(image, sourceX, sourceY, cropSide, cropSide, 0, 0, CROP_OUTPUT_SIZE, CROP_OUTPUT_SIZE);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) throw new Error("Could not prepare the cropped photo. Try again.");
    return new File([blob], "profile-picture.jpg", { type: "image/jpeg", lastModified: Date.now() });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameTouched(true);
    setError("");
    const normalizedName = name.trim();
    if (!normalizedName || normalizedName.length > 100) return;

    try {
      const croppedAvatar = await createCroppedAvatar();
      const saved = await onSave(normalizedName, croppedAvatar);
      if (saved) onCancel();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the profile.");
    }
  }

  const bounds = imageBounds();

  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
          {sourceUrl && dimensions ? (
            <span className="size-10 shrink-0 overflow-hidden rounded-full border border-slate-200">
              <img src={sourceUrl} alt="Selected profile preview" className="size-full object-cover" />
            </span>
          ) : (
            <Avatar user={{ id: 1, name: displayName }} src={avatarUrl} />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{name.trim() || displayName}</p>
            <p className="mt-1 truncate text-xs text-slate-500">{email}</p>
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Username</span>
          <span className="relative block">
            <UserRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => setNameTouched(true)}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "profile-name-error" : undefined}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
              placeholder="Your name"
            />
          </span>
          {nameError && <span id="profile-name-error" role="alert" className="mt-1.5 block text-xs text-rose-600">{nameError}</span>}
          {!nameError && <span className="mt-1.5 block text-[11px] text-slate-500">This name appears in your account and workspace.</span>}
        </label>

        <div>
          <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
            <ImagePlus size={15} />
            {sourceUrl ? "Choose another photo" : avatarUrl ? "Change profile picture" : "Choose profile picture"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                selectPhoto(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
          </label>
          <p className="mt-1.5 text-[11px] text-slate-500">PNG, JPG, or WebP. Maximum source size 15 MB.</p>
        </div>

        {sourceUrl && <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div
            ref={viewportRef}
            className="relative mx-auto aspect-square w-full max-w-[280px] touch-none overflow-hidden rounded-xl border border-slate-300 bg-slate-950"
            onPointerDown={startDrag}
            onPointerMove={moveCrop}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
          >
            <img
              ref={imageRef}
              src={sourceUrl}
              alt="Drag to position your profile photo"
              draggable={false}
              onLoad={(event) => setDimensions({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
              className="pointer-events-none absolute max-w-none select-none"
              style={{
                width: dimensions ? dimensions.width * bounds.scale : "100%",
                height: dimensions ? dimensions.height * bounds.scale : "100%",
                left: dimensions ? bounds.imageLeft : 0,
                top: dimensions ? bounds.imageTop : 0,
              }}
            />
            {dimensions && cropRect && <div
              role="group"
              aria-label="Square photo crop selection. Drag inside to move or drag a corner to resize."
              className="absolute cursor-move border-2 border-white shadow-[0_0_0_999px_rgba(2,8,23,.62)]"
              style={{ left: cropRect.left, top: cropRect.top, width: cropRect.size, height: cropRect.size }}
              onPointerDown={startDrag}
              onPointerMove={moveCrop}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
            >
              {(["nw", "ne", "sw", "se"] as const).map((handle) => <button
                key={handle}
                type="button"
                data-crop-handle={handle}
                aria-label={`Resize crop ${handle}`}
                className={`absolute z-10 size-4 rounded-full border-2 border-blue-700 bg-white shadow ${handle.includes("n") ? "top-[-8px]" : "bottom-[-8px]"} ${handle.includes("w") ? "left-[-8px]" : "right-[-8px]"} ${handle === "nw" ? "cursor-nw-resize" : handle === "ne" ? "cursor-ne-resize" : handle === "sw" ? "cursor-sw-resize" : "cursor-se-resize"}`}
              />)}
            </div>}
          </div>
          <div className="mx-auto mt-3 flex max-w-[280px] items-center gap-2 text-slate-500">
            <ZoomIn size={15} className="shrink-0" />
            <input
              aria-label="Zoom profile picture"
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-500"><Move size={12} className="mr-1 inline" />Drag the square to move it, drag a corner to crop, or zoom · saved as 512 × 512</p>
        </div>}

        <div className="rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-500">
          Access role: <span className="font-semibold capitalize text-slate-700">{role}</span> · Email: <span className="font-medium text-slate-700">{email}</span>
          <span className="mt-1 block">To change your email, use the verified email-change flow. To update your face data, use Face Enrollment.</span>
        </div>

        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-700">{error}</p>}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
        <button type="button" onClick={onCancel} disabled={busy} className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50">Cancel</button>
        <button type="submit" disabled={busy} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">
          {busy && <LoaderCircle size={15} className="animate-spin" />}{busy ? "Saving profile…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
