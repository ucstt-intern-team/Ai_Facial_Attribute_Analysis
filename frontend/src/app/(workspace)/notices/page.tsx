"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Bell, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { useWorkspacePage } from "../_components/workspace-page-context";
import type { NoticeRow } from "@/types";

function formatNoticeDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function NoticeBoardPage() {
  const { role } = useWorkspacePage();
  const isStudentAffairs = role === "student_affairs";
  const [notices, setNotices] = useState<NoticeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadNotices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/notices", { cache: "no-store" });
      const result = await response.json().catch(() => ({})) as { notices?: NoticeRow[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not load notices.");
      setNotices(result.notices ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load notices.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadNotices(); }, [loadNotices]);

  async function publishNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, published: true }),
      });
      const result = await response.json().catch(() => ({})) as { notice?: NoticeRow; error?: string; notificationWarning?: string | null };
      if (!response.ok || !result.notice) throw new Error(result.error || "Could not publish this notice.");
      setNotices((current) => [result.notice!, ...current]);
      setTitle("");
      setBody("");
      setSuccess(result.notificationWarning || "Notice published for students.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not publish this notice.");
    } finally {
      setBusy(false);
    }
  }

  async function removeNotice(notice: NoticeRow) {
    if (!window.confirm(`Remove “${notice.title}” from the notice board?`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/notices/${notice.id}`, { method: "DELETE" });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not remove this notice.");
      setNotices((current) => current.filter((item) => item.id !== notice.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove this notice.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200"><Bell size={20} /></span>
          <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">Campus updates</p><h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Notice board</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">Activities, deadlines, and announcements published by student affairs.</p></div>
        </div>
      </header>

      {isStudentAffairs && <form onSubmit={publishNotice} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Publish a notice</h3>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">Title</span><input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={140} placeholder="e.g. Orientation week schedule" className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-blue-400 dark:border-slate-600 dark:bg-slate-950 dark:text-white" /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">Details</span><textarea value={body} onChange={(event) => setBody(event.target.value)} required maxLength={8000} rows={4} placeholder="Add date, location, and details for students." className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none focus:border-blue-400 dark:border-slate-600 dark:bg-slate-950 dark:text-white" /></label>
        <button disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition hover:bg-blue-800 disabled:opacity-60">{busy ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />} Publish notice</button>
      </form>}

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
      {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">{success}</p>}

      <div className="space-y-3">
        {loading ? <div role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">Loading notices…</div> : notices.length ? notices.map((notice) => <article key={notice.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">{formatNoticeDate(notice.created_at)}{!notice.published && <span className="ml-2 text-amber-600">Draft</span>}</p><h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">{notice.title}</h3></div>{isStudentAffairs && <button type="button" disabled={busy} onClick={() => void removeNotice(notice)} aria-label={`Remove notice: ${notice.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:hover:bg-rose-950/40 dark:hover:text-rose-200"><Trash2 size={16} /></button>}</div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">{notice.body}</p></article>) : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900"><Bell className="mx-auto size-8 text-slate-400" /><h3 className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">No notices yet</h3><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">New university activities and announcements will appear here.</p></div>}
      </div>
    </section>
  );
}
