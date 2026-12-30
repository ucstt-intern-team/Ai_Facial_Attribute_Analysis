
"use client";

import { ClipboardList, LoaderCircle, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { ToastMessage, UserRow } from "@/types";
import { getInitials } from "@/lib/utils";

export function AppMark({ small = false }: { small?: boolean }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-cyan-200/30 bg-[#071522] shadow-lg shadow-blue-950/20 ${
        small ? "size-9 rounded-[11px]" : "size-11"
      }`}
    >
      <img
        src="/facebridge-logo1.jpg"
        alt=""
        aria-hidden="true"
        className="size-full object-cover object-center"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan-300/10 via-transparent to-blue-950/30"
      />
    </div>
  );
}

export function Avatar({
  user,
  size = "normal",
  src,
}: {
  user: Pick<UserRow, "id" | "name">;
  size?: "normal" | "small";
  src?: string | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const colors = [
    "bg-blue-100 text-blue-700",
    "bg-sky-100 text-sky-700",
    "bg-indigo-100 text-indigo-700",
    "bg-cyan-100 text-cyan-800",
  ];

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${
        colors[Math.abs(user.id) % colors.length]
      } ${size === "small" ? "size-8 text-[10px]" : "size-10 text-xs"}`}
    >
      {src && src !== failedSrc ? (
        <img
          src={src}
          onError={() => setFailedSrc(src)}
          alt=""
          aria-hidden="true"
          className="size-full rounded-full object-cover"
        />
      ) : (
        getInitials(user.name)
      )}
    </span>
  );
}

export function Toast({
  toast,
  onClose,
}: {
  toast: ToastMessage;
  onClose: () => void;
}) {
  const color =
    toast.kind === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : toast.kind === "error"
        ? "border-rose-200 bg-rose-50 text-rose-900"
        : "border-sky-200 bg-sky-50 text-sky-900";

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-[80] flex max-w-[calc(100vw-2.5rem)] items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl ${color}`}
    >
      <span className="pt-0.5">{toast.message}</span>

      <button
        type="button"
        onClick={onClose}
        className="rounded-md p-0.5 opacity-70 transition hover:opacity-100"
        aria-label="Dismiss notification"
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </span>

      <span className="flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 text-slate-400 transition focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-50">
        {icon}
        {children}
      </span>
    </label>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={`flex h-12 w-full min-w-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-slate-400 shadow-sm transition-[border-color,box-shadow] focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-400 dark:focus-within:border-blue-500 dark:focus-within:ring-blue-950 ${className}`}>
      <Search size={16} />

      <input
        type="search"
        autoComplete="off"
        aria-label={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="search-box-input min-w-0 w-full appearance-none rounded-full border-0 bg-transparent text-sm text-slate-900 outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0 focus-visible:!outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
      />
    </label>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`inline-flex size-8 items-center justify-center rounded-lg transition ${
        danger
          ? "text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
          : "text-slate-500 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-blue-950/70 dark:hover:text-blue-300"
      }`}
    >
      {children}
    </button>
  );
}

export function EmptyState({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
        <ClipboardList size={22} />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h3>

      <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-300">
        {detail}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PrimaryButton({
  onClick,
  children,
  disabled = false,
}: {
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm shadow-blue-900/10 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

// --------------------------------------------------
// Modal Frame
// --------------------------------------------------

export function ModalFrame({
  title,
  onClose,
  children,
  width = "max-w-[520px]",
  showEyebrow = true,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
  showEyebrow?: boolean;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className={`max-h-[92vh] w-full ${width} overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-2xl`}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-5 dark:border-slate-700 sm:px-6">
          <div>
            {showEyebrow && (
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">
                Identity workspace
              </p>
            )}

            <h2
              id="dialog-title"
              className={`${
                showEyebrow ? "mt-1" : ""
              } text-lg font-semibold text-slate-900 dark:text-slate-100`}
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {children}
      </section>
    </div>
  );
}

// --------------------------------------------------
// Modal Actions
// --------------------------------------------------

export function ModalActions({
  busy,
  onClose,
  submitLabel,
}: {
  busy: boolean;
  onClose: () => void;
  submitLabel: string;
}) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onClose}
        disabled={busy}
        className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        Cancel
      </button>

      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
      >
        {busy && <LoaderCircle size={15} className="animate-spin" />}
        {busy ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}

// --------------------------------------------------
// Confirm Delete Dialog
// --------------------------------------------------

export function ConfirmDeleteDialog({
  title,
  message,
  busy,
  onClose,
  onConfirm,
}: {
  title: string;
  message: ReactNode;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <ModalFrame
      title={title}
      onClose={busy ? () => undefined : onClose}
      width="max-w-[430px]"
      showEyebrow={false}
    >
      <div className="p-6">
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
          {message}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {busy && <LoaderCircle size={15} className="animate-spin" />}
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

// --------------------------------------------------
// Stat Card
// --------------------------------------------------

export function StatCard({
  label,
  value,
  detail,
  icon,
  color,
}: {
  label: string;
  value: number;
  detail: string;
  icon: ReactNode;
  color: "emerald" | "sky" | "amber";
}) {
  const colors = {
    emerald: "bg-emerald-50 text-emerald-700",
    sky: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">
          {label}
        </span>

        <span
          className={`flex size-9 items-center justify-center rounded-xl ${colors[color]}`}
        >
          {icon}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-3xl font-semibold tracking-tight text-slate-900">
          {value}
        </p>

        <p className="mt-1 text-[11px] text-slate-400">{detail}</p>
      </div>
    </article>
  );
}

// --------------------------------------------------
// Progress Line
// --------------------------------------------------

export function ProgressLine({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const percent = total ? (count / total) * 100 : 0;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-slate-500">{label}</span>
        <span className="font-semibold text-slate-700">{count}</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
