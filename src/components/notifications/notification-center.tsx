"use client";

import { useMemo, useState } from "react";
import { Bell, Building2, Check, CheckCheck, Clock3, ShieldAlert, Trash2 } from "lucide-react";
import type { NotificationCategory, NotificationRow } from "@/types";
import { EmptyState } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";

type Filter = "all" | NotificationCategory;

type Props = {
  notifications: NotificationRow[];
  loading: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
  onOpen: (notification: NotificationRow) => void;
};

export default function NotificationCenter({ notifications, loading, onMarkRead, onMarkAllRead, onDelete, onOpen }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const unreadCount = notifications.filter((notification) => !notification.read_at).length;
  const visibleNotifications = useMemo(() => notifications.filter((notification) => filter === "all" || notification.category === filter), [notifications, filter]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs text-slate-500">Security events and workspace activity for your account.</p>
          <p className="mt-1 text-[11px] text-slate-400">{unreadCount} unread {unreadCount === 1 ? "alert" : "alerts"}</p>
        </div>
        <button type="button" onClick={onMarkAllRead} disabled={!unreadCount} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
          <CheckCheck size={14} /> Mark all read
        </button>
      </div>

      <div role="tablist" aria-label="Filter notifications" className="flex gap-1 border-b border-slate-100 px-5 py-3 sm:px-6">
        {(["all", "security", "workspace"] as const).map((value) => (
          <button key={value} type="button" role="tab" aria-selected={filter === value} onClick={() => setFilter(value)} className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${filter === value ? "bg-blue-50 text-blue-800" : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"}`}>
            {value === "all" ? "All alerts" : `${value} alerts`}
          </button>
        ))}
      </div>

      {loading && notifications.length === 0 ? (
        <div className="space-y-3 p-5 sm:p-6" role="status" aria-label="Loading notifications">
          <Skeleton className="h-[76px] rounded-xl" /><Skeleton className="h-[76px] rounded-xl" /><Skeleton className="h-[76px] rounded-xl" />
        </div>
      ) : visibleNotifications.length ? (
        <ul className="divide-y divide-slate-100">
          {visibleNotifications.map((notification) => {
            const Icon = notification.category === "security" ? ShieldAlert : Building2;
            return (
              <li key={notification.id} className={`flex items-start gap-3 px-5 py-4 transition sm:px-6 ${notification.read_at ? "bg-white" : "bg-blue-50/40"}`}>
                <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${notification.category === "security" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"}`}><Icon size={17} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold text-slate-900">{notification.title}</p>
                    {!notification.read_at && <span className="size-1.5 rounded-full bg-blue-600" aria-label="Unread" />}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500">{notification.category}</span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-600">{notification.message}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-400"><Clock3 size={12} />{formatRelativeTime(notification.created_at)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {notification.href && <button type="button" onClick={() => onOpen(notification)} className="text-xs font-semibold text-blue-700 transition hover:text-blue-900">View details</button>}
                    {!notification.read_at && <button type="button" onClick={() => onMarkRead(notification.id)} className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-slate-800"><Check size={12} /> Mark read</button>}
                  </div>
                </div>
                <button type="button" onClick={() => onDelete(notification.id)} aria-label={`Delete notification: ${notification.title}`} className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14} /></button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="p-5 sm:p-6"><EmptyState title="You're all caught up" detail={filter === "all" ? "Security and workspace alerts will appear here when something happens." : `There are no ${filter} alerts to show.`} action={<span className="inline-flex items-center gap-2 text-xs text-slate-400"><Bell size={14} /> Alerts stay in your account until deleted.</span>} /></div>
      )}
    </section>
  );
}

function formatRelativeTime(value: string) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Recently";
  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [["year", 31_536_000], ["month", 2_592_000], ["day", 86_400], ["hour", 3_600], ["minute", 60]];
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, unitSeconds] of units) {
    if (Math.abs(seconds) >= unitSeconds) return formatter.format(Math.round(seconds / unitSeconds), unit);
  }
  return formatter.format(seconds, "second");
}
