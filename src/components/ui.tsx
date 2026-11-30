"use client";

import { Check, CheckCheck, CircleHelp, Clock3, ClipboardList, LoaderCircle, Search, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import type { ReactNode } from "react";
import type { ToastMessage, UserRow } from "@/types";
import { getInitials, prettyStatus } from "@/lib/utils";

export function AppMark({ small = false }: { small?: boolean }) {
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-xl bg-violet-500 text-white shadow-lg shadow-violet-950/30 ${small ? "size-9 rounded-[11px]" : "size-11"}`}>
      <span className={`font-black tracking-[-0.08em] ${small ? "text-sm" : "text-base"}`}>DF</span>
    </div>
  );
}

export function StatusBadge({ status }: { status: string | null }) {
  const normalized = status || "pending";
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    in_progress: "bg-sky-50 text-sky-700 ring-sky-200",
    completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  };
  const Icon = normalized === "completed" ? Check : normalized === "in_progress" ? Clock3 : CircleHelp;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[normalized] || "bg-slate-100 text-slate-600 ring-slate-200"}`}>
      <Icon size={13} strokeWidth={2.2} />
      {prettyStatus(normalized)}
    </span>
  );
}

export function Avatar({ user, size = "normal" }: { user: Pick<UserRow, "id" | "name">; size?: "normal" | "small" }) {
  const colors = ["bg-violet-100 text-violet-700", "bg-sky-100 text-sky-700", "bg-rose-100 text-rose-700", "bg-amber-100 text-amber-700"];
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${colors[Math.abs(user.id) % colors.length]} ${size === "small" ? "size-8 text-[10px]" : "size-10 text-xs"}`}>
      {getInitials(user.name)}
    </span>
  );
}

export function Toast({ toast, onClose }: { toast: ToastMessage; onClose: () => void }) {
  const color = toast.kind === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : toast.kind === "error" ? "border-rose-200 bg-rose-50 text-rose-900" : "border-sky-200 bg-sky-50 text-sky-900";
  return (
    <div role="status" className={`fixed bottom-5 right-5 z-[80] flex max-w-[calc(100vw-2.5rem)] items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl ${color}`}>
      <span className="pt-0.5">{toast.message}</span>
      <button type="button" onClick={onClose} className="rounded-md p-0.5 opacity-70 transition hover:opacity-100" aria-label="Dismiss notification"><X size={16} /></button>
    </div>
  );
}

export function Field({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700">{label}</span>
      <span className="flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 text-slate-400 transition focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-50">
        {icon}
        {children}
      </span>
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder = "Search..." }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="flex h-10 w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-400 focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-50 sm:w-[250px]">
      <Search size={16} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400" />
    </label>
  );
}

export function IconButton({ label, onClick, children, danger = false }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className={`inline-flex size-8 items-center justify-center rounded-lg transition ${danger ? "text-slate-400 hover:bg-rose-50 hover:text-rose-600" : "text-slate-400 hover:bg-violet-50 hover:text-violet-700"}`}>{children}</button>;
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600"><ClipboardList size={22} /></div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-500">{detail}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PrimaryButton({ onClick, children, disabled = false }: { onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white shadow-sm shadow-violet-600/15 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50">{children}</button>;
}

export function ModalFrame({ title, onClose, children, width = "max-w-[520px]" }: { title: string; onClose: () => void; children: ReactNode; width?: string }) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="dialog-title" className={`max-h-[92vh] w-full ${width} overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl`}>
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600">Workspace</p><h2 id="dialog-title" className="mt-1 text-lg font-semibold text-slate-900">{title}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ModalActions({ busy, onClose, submitLabel }: { busy: boolean; onClose: () => void; submitLabel: string }) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
      <button type="button" onClick={onClose} disabled={busy} className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50">Cancel</button>
      <button type="submit" disabled={busy} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60">{busy && <LoaderCircle size={15} className="animate-spin" />}{busy ? "Saving…" : submitLabel}</button>
    </div>
  );
}

export function ConfirmDeleteDialog({ title, message, busy, onClose, onConfirm }: { title: string; message: ReactNode; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <ModalFrame title={title} onClose={busy ? () => undefined : onClose} width="max-w-[430px]">
      <div className="p-6">
        <div className="flex size-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><Trash2 size={19} /></div>
        <p className="mt-4 text-sm leading-6 text-slate-500">{message}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy} className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
          <button type="button" onClick={onConfirm} disabled={busy} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">{busy && <LoaderCircle size={15} className="animate-spin" />}{busy ? "Deleting…" : "Delete"}</button>
        </div>
      </div>
    </ModalFrame>
  );
}

export function StatCard({ label, value, detail, icon, color }: { label: string; value: number; detail: string; icon: ReactNode; color: "violet" | "emerald" | "sky" | "amber" }) {
  const colors = { violet: "bg-violet-50 text-violet-700", emerald: "bg-emerald-50 text-emerald-700", sky: "bg-sky-50 text-sky-700", amber: "bg-amber-50 text-amber-700" };
  return <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">{label}</span><span className={`flex size-9 items-center justify-center rounded-xl ${colors[color]}`}>{icon}</span></div><div className="mt-4"><p className="text-3xl font-semibold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-[11px] text-slate-400">{detail}</p></div></article>;
}

export function ProgressLine({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const percent = total ? (count / total) * 100 : 0;
  return <div><div className="mb-1.5 flex items-center justify-between text-xs"><span className="text-slate-500">{label}</span><span className="font-semibold text-slate-700">{count}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${percent}%` }} /></div></div>;
}

export function RecentTaskIcon({ status }: { status: string | null }) {
  if (status === "completed") return <CheckCheck size={16} />;
  if (status === "in_progress") return <Clock3 size={16} />;
  return <ClipboardList size={16} />;
}
