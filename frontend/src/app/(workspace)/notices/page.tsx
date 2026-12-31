
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Megaphone,
  LoaderCircle,
  Plus,
  Trash2,
  CalendarDays,
  GraduationCap,
  Info,
} from "lucide-react";

import { useWorkspacePage } from "../_components/workspace-page-context";
import type { NoticeRow } from "@/types";

function formatNoticeDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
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
      const response = await fetch("/api/notices", {
        cache: "no-store",
      });

      const result = await response.json().catch(() => ({})) as {
        notices?: NoticeRow[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(result.error || "Could not load notices.");
      }

      setNotices(result.notices ?? []);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load notices."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotices();
  }, [loadNotices]);

  async function publishNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/notices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          body,
          published: true,
        }),
      });

      const result = await response.json().catch(() => ({})) as {
        notice?: NoticeRow;
        error?: string;
        notificationWarning?: string | null;
      };

      if (!response.ok || !result.notice) {
        throw new Error(
          result.error || "Could not publish this notice."
        );
      }

      setNotices((current) => [
        result.notice!,
        ...current,
      ]);

      setTitle("");
      setBody("");

      setSuccess(
        result.notificationWarning ||
        "Your announcement has been published successfully."
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not publish this notice."
      );
    } finally {
      setBusy(false);
    }
  }

  async function removeNotice(notice: NoticeRow) {
    if (
      !window.confirm(
        `Remove "${notice.title}" from the notice board?`
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/notices/${notice.id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json().catch(() => ({})) as {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          result.error || "Could not remove this notice."
        );
      }

      setNotices((current) =>
        current.filter((item) => item.id !== notice.id)
      );

      setSuccess("Notice removed successfully.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not remove this notice."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-5xl space-y-5">

      {/* HEADER */}

      <header className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">

        <div className="bg-gradient-to-r from-[#142b4b] to-[#242047] p-6 text-white sm:p-8">

          <div className="flex items-start gap-4">

            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-amber-300">
              <Megaphone size={24} />
            </span>

            <div className="min-w-0">

              

              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Notice Board
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Stay informed about important university announcements,
                student registration updates, academic activities,
                and upcoming deadlines.
              </p>

            </div>

          </div>

          <div className="mt-6 flex flex-wrap gap-4 text-xs text-slate-300">

            

            <span className="flex items-center gap-2">
              <CalendarDays size={15} className="text-cyan-300" />
              Important Dates
            </span>

            <span className="flex items-center gap-2">
              <Megaphone size={15} className="text-cyan-300" />
              University Announcements
            </span>

          </div>

        </div>

        {/* INFORMATION */}

        <div className="flex items-start gap-3 p-4 sm:p-5">

          <Info
            size={18}
            className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
          />

          <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
            The Notice Board provides a centralized place for
            sharing important information with students.
            Check regularly to stay updated on registration
            activities and university announcements.
          </p>

        </div>

      </header>

      {/* PUBLISH NOTICE */}

      {isStudentAffairs && (

        <form
          onSubmit={publishNotice}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6"
        >

          <div className="flex items-center gap-3">

            <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <Plus size={19} />
            </span>

            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Publish a new announcement
              </h3>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Share important information with students.
              </p>
            </div>

          </div>

          <label className="block">

            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Notice title
            </span>

            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={140}
              placeholder="e.g. Student registration deadline"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-950 dark:text-white dark:focus:ring-blue-900/30"
            />

          </label>

          <label className="block">

            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Announcement details
            </span>

            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              required
              maxLength={8000}
              rows={4}
              placeholder="Provide the announcement details, important dates, instructions, and other information for students..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-950 dark:text-white dark:focus:ring-blue-900/30"
            />

          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">

            <p className="text-[11px] text-slate-400">
              Published announcements will appear on the Notice Board.
            </p>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-blue-700 px-5 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {busy ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Plus size={14} />
              )}

              Publish announcement

            </button>

          </div>

        </form>

      )}

      {/* ERROR MESSAGE */}

      {error && (

        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>

      )}

      {/* SUCCESS MESSAGE */}

      {success && (

        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"
        >
          {success}
        </p>

      )}

      {/* NOTICE LIST */}

      <div className="space-y-4">

        <div className="flex items-center justify-between gap-3">

          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Latest Announcements
            </h3>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              University news and important student updates.
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
            {notices.length} {notices.length === 1 ? "Notice" : "Notices"}
          </span>

        </div>

        {/* LOADING */}

        {loading ? (

          <div
            role="status"
            className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900"
          >
            <LoaderCircle className="mx-auto mb-3 size-6 animate-spin text-blue-600" />
            Loading announcements...
          </div>

        ) : notices.length ? (

          notices.map((notice) => (

            <article
              key={notice.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900 sm:p-6"
            >

              <div className="flex items-start justify-between gap-4">

                <div className="flex min-w-0 items-start gap-3">

                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                    <Megaphone size={19} />
                  </span>

                  <div className="min-w-0">

                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {formatNoticeDate(notice.created_at)}

                      {!notice.published && (
                        <span className="ml-2 text-amber-600">
                          Draft
                        </span>
                      )}
                    </p>

                    <h3 className="mt-2 whitespace-normal break-words text-base font-bold text-slate-900 dark:text-white">
                      {notice.title}
                    </h3>

                  </div>

                </div>

                {isStudentAffairs && (

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void removeNotice(notice)}
                    aria-label={`Remove notice: ${notice.title}`}
                    className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:hover:bg-rose-950/40 dark:hover:text-rose-200"
                  >
                    <Trash2 size={16} />
                  </button>

                )}

              </div>

              <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">

                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">
                  {notice.body}
                </p>

              </div>

              <div className="mt-4 flex items-center gap-2 text-[10px] font-medium text-slate-400">

                <GraduationCap size={14} />
                SSRS University Announcement

              </div>

            </article>

          ))

        ) : (

          /* EMPTY STATE */

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">

            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">

              <Megaphone size={27} />

            </span>

            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              No announcements yet
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-500 dark:text-slate-400">
              There are currently no published announcements.
              Important student registration updates, university
              activities, and other notices will appear here
              when they are published.
            </p>

            {isStudentAffairs && (

              <p className="mt-4 text-xs font-medium text-blue-600 dark:text-blue-400">
                Use the form above to publish your first announcement.
              </p>

            )}

          </div>

        )}

      </div>

    </section>
  );
}
