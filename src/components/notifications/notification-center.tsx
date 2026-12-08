"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, format, formatDistanceToNow, isValid, parseISO } from "date-fns";
import { Bell, Building2, Check, CheckCheck, Clock3, Eye, ShieldAlert, Trash2 } from "lucide-react";
import type { AppRole, NotificationCategory, NotificationRow } from "@/types";
import { EmptyState, ModalFrame } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { readLoginType } from "@/lib/login-type";

type Filter = "all" | NotificationCategory;

type Props = {
  notifications: NotificationRow[];
  loading: boolean;
  role: AppRole;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
};

export default function NotificationCenter({ notifications, loading, role, onMarkRead, onMarkAllRead, onDelete }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [loginType, setLoginType] = useState<AppRole>("user");
  const [preview, setPreview] = useState<NotificationRow | null>(null);

  useEffect(() => {
    const storedLoginType = readLoginType();
    setLoginType(role === "admin" && storedLoginType === "admin" ? "admin" : "user");
  }, [role]);

  const isAdmin = loginType === "admin";
  const scopedNotifications = useMemo(
    () => isAdmin ? notifications : notifications.filter((notification) => notification.category === "security"),
    [isAdmin, notifications],
  );
  const unreadCount = scopedNotifications.filter((notification) => !notification.read_at).length;
  const activeFilter = isAdmin ? filter : "security";
  const visibleNotifications = useMemo(
    () => scopedNotifications.filter((notification) => activeFilter === "all" || notification.category === activeFilter),
    [activeFilter, scopedNotifications],
  );
  const filters: Filter[] = isAdmin ? ["all", "security", "workspace"] : ["security"];

  function previewNotification(notification: NotificationRow) {
    if (!notification.read_at) {
      setPreview({ ...notification, read_at: new Date().toISOString() });
      onMarkRead(notification.id);
      return;
    }
    setPreview(notification);
  }

  return (
    <section className="flex min-h-[calc(100vh-6.5rem)] w-full flex-col overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-sm shadow-slate-200/30">
      <div className="flex flex-col gap-5 border-b border-slate-100 bg-gradient-to-r from-white via-white to-blue-50/60 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-7">
        <div>
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700">Account activity · 15 day timeline</p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.04em] text-slate-900">{isAdmin ? "Notification center" : "System alerts"}</h2>
          <p className="mt-1.5 text-xs text-slate-500">{isAdmin ? "Security events and workspace changes linked to your admin account." : "Security alerts related to your account."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-400">Unread</p><p className="mt-0.5 text-sm font-semibold text-slate-900">{unreadCount}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2"><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-400">Stored for</p><p className="mt-0.5 text-sm font-semibold text-slate-900">15 days</p></div>
          <button type="button" onClick={onMarkAllRead} disabled={!unreadCount} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#10243a] px-3.5 text-xs font-semibold text-white transition hover:bg-[#183552] disabled:cursor-not-allowed disabled:opacity-40"><CheckCheck size={14} /> Mark all read</button>
        </div>
      </div>

      <div role="tablist" aria-label="Filter notifications" className="flex gap-1 border-b border-slate-100 px-5 py-3 sm:px-8">
        {filters.map((value) => (
          <button key={value} type="button" role="tab" aria-selected={isAdmin ? filter === value : value === "security"} onClick={() => setFilter(value)} className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${(isAdmin ? filter === value : value === "security") ? "bg-blue-50 text-blue-800" : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"}`}>
            {value === "all" ? "All alerts" : value === "security" ? "System alerts" : "Workspace alerts"}
          </button>
        ))}
      </div>

      {loading && notifications.length === 0 ? (
        <div className="space-y-3 p-5 sm:p-6" role="status" aria-label="Loading notifications">
          <Skeleton className="h-[76px] rounded-xl" /><Skeleton className="h-[76px] rounded-xl" /><Skeleton className="h-[76px] rounded-xl" />
        </div>
      ) : visibleNotifications.length ? (
        <ul className="flex-1 divide-y divide-slate-100">
          {visibleNotifications.map((notification) => {
            const Icon = notification.category === "security" ? ShieldAlert : Building2;
            return (
              <li key={notification.id} className={`flex items-start gap-3 px-5 py-5 transition sm:px-8 ${notification.read_at ? "bg-white" : "bg-blue-50/40"}`}>
                <span className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${notification.category === "security" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"}`}><Icon size={18} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold text-slate-900">{notification.title}</p>
                    {!notification.read_at && <span className="size-1.5 rounded-full bg-blue-600" aria-label="Unread" />}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500">{notification.category === "security" ? "system" : "workspace"}</span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-600">{notification.message}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-400"><Clock3 size={12} /><time dateTime={notification.created_at} title={formatTimestamp(notification.created_at)}>{formatRelativeTime(notification.created_at)}</time></p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {!notification.read_at && <button type="button" onClick={() => onMarkRead(notification.id)} className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-slate-800"><Check size={12} /> Mark read</button>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => previewNotification(notification)} title="Preview notification" aria-label={`Preview ${notification.title}`} className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-700"><Eye size={16} /></button>
                  <button type="button" onClick={() => onDelete(notification.id)} title="Delete notification" aria-label={`Delete notification: ${notification.title}`} className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-1 items-center justify-center p-8"><EmptyState title="You're all caught up" detail={isAdmin ? "Security and workspace alerts will appear here when activity is recorded." : "System security alerts for your account will appear here."} action={<span className="inline-flex items-center gap-2 text-xs text-slate-400"><Bell size={14} /> Alerts are kept for 15 days.</span>} /></div>
      )}
      <footer className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-[10px] text-slate-400 sm:px-8">Showing {visibleNotifications.length} {visibleNotifications.length === 1 ? "alert" : "alerts"} from the last 15 days.</footer>
      {preview && <NotificationPreview notification={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}

function NotificationPreview({ notification, onClose }: { notification: NotificationRow; onClose: () => void }) {
  const Icon = notification.category === "security" ? ShieldAlert : Building2;
  const expiryDate = parseISO(notification.created_at);
  const expiresAt = isValid(expiryDate) ? format(addDays(expiryDate, 15), "PPpp") : "15 days after it was received";

  return (
    <ModalFrame title="Notification details" onClose={onClose} width="max-w-[560px]">
      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${notification.category === "security" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"}`}><Icon size={19} /></span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">{notification.category === "security" ? "System alert" : "Workspace alert"}</p>
            <h3 className="mt-1 text-base font-semibold text-slate-900">{notification.title}</h3>
            <p className="mt-1 text-[11px] text-slate-500">Received {formatRelativeTime(notification.created_at)}</p>
          </div>
          <span className={`mt-1 size-2 shrink-0 rounded-full ${notification.read_at ? "bg-slate-300" : "bg-blue-600"}`} aria-label={notification.read_at ? "Read" : "Unread"} />
        </div>

        <section>
          <h4 className="text-xs font-semibold text-slate-500">Details</h4>
          <p className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-slate-100 bg-white p-4 text-sm leading-6 text-slate-700">{notification.message}</p>
        </section>

        <dl className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
          <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Event</dt><dd className="mt-1 text-xs font-medium capitalize text-slate-700">{notification.event_type.replaceAll("_", " ")}</dd></div>
          <div><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Received</dt><dd className="mt-1 text-xs font-medium text-slate-700">{formatTimestamp(notification.created_at)}</dd></div>
          <div className="sm:col-span-2"><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Stored until</dt><dd className="mt-1 text-xs font-medium text-slate-700">{expiresAt}</dd></div>
        </dl>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="inline-flex h-10 items-center justify-center rounded-xl bg-[#10243a] px-4 text-xs font-semibold text-white transition hover:bg-[#183552]">Close preview</button>
        </div>
      </div>
    </ModalFrame>
  );
}

function formatRelativeTime(value: string) {
  const date = parseISO(value);
  return isValid(date) ? formatDistanceToNow(date, { addSuffix: true }) : "Recently";
}

function formatTimestamp(value: string) {
  const date = parseISO(value);
  return isValid(date) ? format(date, "PPpp") : "Unknown time";
}
