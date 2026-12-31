
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDays,
  format,
  formatDistanceToNow,
  isValid,
  parseISO,
} from "date-fns";

import {
  AlertCircle,
  Bell,
  Building2,
  Check,
  CheckCheck,
  Clock3,
  Eye,
  LoaderCircle,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  UserRoundPen,
} from "lucide-react";

import type {
  NotificationCategory,
  NotificationRow,
} from "@/types";

import {
  ConfirmDeleteDialog,
  EmptyState,
  ModalFrame,
} from "@/components/ui";

import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { useWorkspacePage } from "../_components/workspace-page-context";
import DeviceNotificationControl from "@/components/notifications/device-notification-control";
import NotificationSoundControl from "@/components/notifications/notification-sound-control";

type Filter = "all" | NotificationCategory;
const NOTIFICATIONS_PER_PAGE = 5;

// --------------------------------------------------
// Notification Icon Helper
// --------------------------------------------------

function getNotificationIcon(notification: NotificationRow) {
  const event = `${notification.event_type} ${notification.title}`
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  // Unsuccessful Sign In - Red Warning
  if (
    event.includes("unsuccessful_sign_in") ||
    event.includes("failed_sign_in") ||
    event.includes("signin_failed") ||
    event.includes("login_failed") ||
    event.includes("sign_in_failed") ||
    event.includes("incorrect_password") ||
    event.includes("invalid_password") ||
    event.includes("failed_login") ||
    event.includes("unsuccessful_login")
  ) {
    return {
      Icon: AlertCircle,
      iconClass: "text-red-600 dark:text-red-400",
      bgClass: "bg-red-50 dark:bg-red-950",
    };
  }

  // User Removed - Red
  if (
    event.includes("user_removed") ||
    event.includes("user_deleted") ||
    event.includes("member_removed") ||
    event.includes("member_deleted") ||
    event.includes("remove_user") ||
    event.includes("delete_user")
  ) {
    return {
      Icon: UserMinus,
      iconClass: "text-red-600 dark:text-red-400",
      bgClass: "bg-red-50 dark:bg-red-950",
    };
  }

  // User Added / Invited - Green
  if (
    event.includes("user_invited") ||
    event.includes("user_added") ||
    event.includes("user_created") ||
    event.includes("member_invited") ||
    event.includes("member_added") ||
    event.includes("invite_user") ||
    event.includes("add_user")
  ) {
    return {
      Icon: UserPlus,
      iconClass: "text-green-700 dark:text-green-300",
      bgClass: "bg-green-50 dark:bg-green-950",
    };
  }

  // Access Role Changed - Purple
  if (
    event.includes("access_role_changed") ||
    event.includes("role_changed") ||
    event.includes("role_updated") ||
    event.includes("user_role_updated") ||
    event.includes("permission_changed") ||
    event.includes("permissions_updated") ||
    event.includes("access_level_changed")
  ) {
    return {
      Icon: ShieldCheck,
      iconClass: "text-violet-700 dark:text-violet-300",
      bgClass: "bg-violet-50 dark:bg-violet-950",
    };
  }

  // Profile Updated - Blue
  if (
    event.includes("profile_updated") ||
    event.includes("profile_changed") ||
    event.includes("profile_picture_updated") ||
    event.includes("username_changed") ||
    event.includes("avatar_updated")
  ) {
    return {
      Icon: UserRoundPen,
      iconClass: "text-blue-700 dark:text-blue-300",
      bgClass: "bg-blue-50 dark:bg-blue-950",
    };
  }

  // Successful Sign Out - Slate
  if (
    event.includes("sign_out") ||
    event.includes("signed_out") ||
    event.includes("logout")
  ) {
    return {
      Icon: LogOut,
      iconClass: "text-slate-600 dark:text-slate-300",
      bgClass: "bg-slate-100 dark:bg-slate-800",
    };
  }

  // Successful Sign In - Green
  if (
    event.includes("sign_in") ||
    event.includes("signed_in") ||
    event.includes("signin") ||
    event.includes("login")
  ) {
    return {
      Icon: LogIn,
      iconClass: "text-green-700 dark:text-green-300",
      bgClass: "bg-green-50 dark:bg-green-950",
    };
  }

  // Other Security Notifications - Amber
  if (notification.category === "security") {
    return {
      Icon: ShieldAlert,
      iconClass: "text-amber-700 dark:text-amber-300",
      bgClass: "bg-amber-50 dark:bg-amber-950",
    };
  }

  if (notification.category === "notice") {
    return {
      Icon: Bell,
      iconClass: "text-emerald-700 dark:text-emerald-300",
      bgClass: "bg-emerald-50 dark:bg-emerald-950",
    };
  }

  // Other Workspace Notifications - Blue
  return {
    Icon: Building2,
    iconClass: "text-blue-700 dark:text-blue-300",
    bgClass: "bg-blue-50 dark:bg-blue-950",
  };
}

export default function NotificationsPage() {
  const {
    notifications,
    loading,
    role,
    onMarkRead,
    onMarkAllRead,
    onDelete,
  } = useWorkspacePage();

  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);

  const [preview, setPreview] =
    useState<NotificationRow | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<NotificationRow | null>(null);

  const [deletingNotificationId, setDeletingNotificationId] =
    useState<string | null>(null);

  // Bulk delete states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] =
    useState(false);

  // Check the actual role loaded from Supabase.
  const isAdmin = role === "student_affairs";

  // Everyone sees personal security and notice alerts. Student Affairs also
  // receives the shared workspace feed.
  const scopedNotifications = useMemo(() => {
    if (isAdmin) {
      return notifications;
    }

    return notifications.filter(
      (notification) => notification.category !== "workspace"
    );
  }, [isAdmin, notifications]);

  const activeFilter: Filter = filter;

  // Get notifications for the currently selected tab.
  const visibleNotifications = useMemo(() => {
    return scopedNotifications.filter((notification) => {
      return (
        activeFilter === "all" ||
        notification.category === activeFilter
      );
    });
  }, [activeFilter, scopedNotifications]);

  const pageCount = Math.max(1, Math.ceil(visibleNotifications.length / NOTIFICATIONS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const pageNotifications = visibleNotifications.slice(
    (currentPage - 1) * NOTIFICATIONS_PER_PAGE,
    currentPage * NOTIFICATIONS_PER_PAGE,
  );

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  // Only count selected notifications that are visible in this tab.
  const selectedVisibleNotifications = useMemo(() => {
    return visibleNotifications.filter((notification) =>
      selectedIds.includes(notification.id)
    );
  }, [visibleNotifications, selectedIds]);

  const allVisibleSelected =
    visibleNotifications.length > 0 &&
    selectedVisibleNotifications.length ===
      visibleNotifications.length;

  const unreadCount = scopedNotifications.filter(
    (notification) => !notification.read_at
  ).length;

  const filters: Filter[] = isAdmin
    ? ["all", "security", "notice", "workspace"]
    : ["all", "security", "notice"];

  // --------------------------------------------------
  // Preview notification
  // --------------------------------------------------

  function previewNotification(notification: NotificationRow) {
    if (!notification.read_at) {
      const updatedNotification = {
        ...notification,
        read_at: new Date().toISOString(),
      };

      setPreview(updatedNotification);
      void onMarkRead(notification.id);
      return;
    }

    setPreview(notification);
  }

  // --------------------------------------------------
  // Delete one notification
  // --------------------------------------------------

  async function confirmDeleteNotification() {
    if (!deleteTarget) return;

    const notificationId = deleteTarget.id;

    setDeletingNotificationId(notificationId);

    try {
      const deleted = await onDelete(notificationId);

      if (deleted) {
        setPreview((current) =>
          current?.id === notificationId ? null : current
        );

        setDeleteTarget(null);

        setSelectedIds((current) =>
          current.filter((id) => id !== notificationId)
        );
      }
    } catch (error) {
      console.error("Failed to delete notification:", error);
    } finally {
      setDeletingNotificationId(null);
    }
  }

  // --------------------------------------------------
  // Select or deselect all visible notifications
  // --------------------------------------------------

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds((current) =>
        current.filter(
          (id) =>
            !visibleNotifications.some(
              (notification) => notification.id === id
            )
        )
      );
    } else {
      setSelectedIds((current) =>
        Array.from(
          new Set([
            ...current,
            ...visibleNotifications.map(
              (notification) => notification.id
            ),
          ])
        )
      );
    }
  }

  // --------------------------------------------------
  // Select or deselect one notification
  // --------------------------------------------------

  function toggleNotificationSelection(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  // --------------------------------------------------
  // Open bulk delete confirmation
  // --------------------------------------------------

  function openBulkDeleteConfirmation() {
    if (
      selectedVisibleNotifications.length === 0 ||
      bulkDeleting
    ) {
      return;
    }

    setShowBulkDeleteConfirm(true);
  }

  // --------------------------------------------------
  // Delete selected notifications
  // --------------------------------------------------

  async function deleteSelectedNotifications() {
    const targets = visibleNotifications.filter((notification) =>
      selectedIds.includes(notification.id)
    );

    if (targets.length === 0 || bulkDeleting) return;

    setBulkDeleting(true);

    const failedIds: string[] = [];

    try {
      for (const notification of targets) {
        try {
          const deleted = await onDelete(notification.id);

          if (!deleted) {
            failedIds.push(notification.id);
          }
        } catch (error) {
          console.error(
            `Failed to delete notification ${notification.id}:`,
            error
          );

          failedIds.push(notification.id);
        }
      }

      setSelectedIds(failedIds);

      setPreview((current) => {
        if (
          current &&
          targets.some(
            (notification) =>
              notification.id === current.id &&
              !failedIds.includes(notification.id)
          )
        ) {
          return null;
        }

        return current;
      });

      setDeleteTarget((current) => {
        if (
          current &&
          targets.some(
            (notification) =>
              notification.id === current.id &&
              !failedIds.includes(notification.id)
          )
        ) {
          return null;
        }

        return current;
      });

      setShowBulkDeleteConfirm(false);
    } finally {
      setBulkDeleting(false);
    }
  }

  // --------------------------------------------------
  // Change notification tab
  // --------------------------------------------------

  function handleFilterChange(value: Filter) {
    setFilter(value);
    setSelectedIds([]);
    setPage(1);
  }

  return (
    <section className="flex min-h-[calc(100vh-6.5rem)] w-full flex-col overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-sm shadow-slate-200/30 dark:border-slate-700 dark:bg-slate-950 dark:shadow-black/20">

      {/* Header */}
      <div className="flex flex-col gap-5 border-b border-slate-100 bg-gradient-to-r from-white via-white to-blue-50/60 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-7 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">

        <div>
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">
            Account activity · 15 day timeline
          </p>

          <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.04em] text-slate-900 dark:text-white">
            {isAdmin ? "Notification center" : "Notifications"}
          </h2>

          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
            {isAdmin
              ? "Account security, university notices, and Student Affairs updates."
              : "Account security alerts and university notices."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <DeviceNotificationControl />
          <NotificationSoundControl />

          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 dark:border-slate-600 dark:bg-slate-800">
            <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-300">
              Unread
            </p>

            <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
              {unreadCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 dark:border-slate-600 dark:bg-slate-800">
            <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-300">
              Stored for
            </p>

            <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
              15 days
            </p>
          </div>

          <button
            type="button"
            onClick={() => void onMarkAllRead()}
            disabled={!unreadCount}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#10243a] px-3.5 text-xs font-semibold text-white transition hover:bg-[#183552] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-700 dark:hover:bg-blue-600"
          >
            <CheckCheck size={14} />
            Mark all read
          </button>

        </div>
      </div>

      {/* Bulk Selection Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 sm:px-8 dark:border-slate-700">

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={toggleSelectAll}
            disabled={
              visibleNotifications.length === 0 || bulkDeleting
            }
            className="size-4 rounded border-slate-300 accent-blue-600"
          />
          Select all
        </label>

        <div className="flex items-center gap-2">

          <span className="text-xs text-slate-500 dark:text-slate-400">
            {selectedVisibleNotifications.length} selected
          </span>

          <button
            type="button"
            onClick={openBulkDeleteConfirmation}
            disabled={
              selectedVisibleNotifications.length === 0 ||
              bulkDeleting
            }
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {bulkDeleting ? (
              <LoaderCircle
                size={15}
                className="animate-spin"
              />
            ) : (
              <Trash2 size={15} />
            )}

            {bulkDeleting
              ? "Deleting..."
              : `Delete  (${selectedVisibleNotifications.length})`}
          </button>

        </div>
      </div>

      {/* Filters */}
      <div
        role="tablist"
        aria-label="Filter notifications"
        className="flex gap-1 border-b border-slate-100 px-5 py-3 sm:px-8 dark:border-slate-700"
      >
        {filters.map((value) => {
          const selected = activeFilter === value;

          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleFilterChange(value)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                selected
                  ? "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              }`}
            >
              {value === "all"
                ? "All"
                : value === "security"
                  ? "Security"
                  : value === "notice"
                    ? "Notice board"
                    : "Workspace"}
            </button>
          );
        })}
      </div>

      {/* Notification List */}
      {loading && notifications.length === 0 ? (

        <div
          className="space-y-3 p-5 sm:p-6"
          role="status"
          aria-label="Loading notifications"
        >
          <Skeleton className="h-[76px] rounded-xl dark:bg-slate-800" />
          <Skeleton className="h-[76px] rounded-xl dark:bg-slate-800" />
          <Skeleton className="h-[76px] rounded-xl dark:bg-slate-800" />
        </div>

      ) : visibleNotifications.length ? (

        <ul className="flex-1 divide-y divide-slate-100 dark:divide-slate-800">

          {pageNotifications.map((notification) => {
            const {
              Icon,
              iconClass,
              bgClass,
            } = getNotificationIcon(notification);

            return (
              <li
                key={notification.id}
                className={`flex items-start gap-3 px-5 py-5 transition sm:px-8 ${
                  notification.read_at
                    ? "bg-white dark:bg-slate-950"
                    : "bg-blue-50/40 dark:bg-blue-950/30"
                }`}
              >

                {/* Select individual notification */}
                <input
                  type="checkbox"
                  checked={selectedIds.includes(notification.id)}
                  onChange={() =>
                    toggleNotificationSelection(notification.id)
                  }
                  disabled={bulkDeleting}
                  aria-label={`Select ${notification.title}`}
                  className="mt-3 size-4 shrink-0 cursor-pointer rounded border-slate-300 accent-blue-600 disabled:cursor-not-allowed"
                />

                {/* Notification Icon */}
                <span
                  className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${bgClass} ${iconClass}`}
                >
                  <Icon size={18} />
                </span>

                <div className="min-w-0 flex-1">

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">

                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {notification.title}
                    </p>

                    {!notification.read_at && (
                      <span
                        className="size-1.5 rounded-full bg-blue-600"
                        aria-label="Unread"
                      />
                    )}

                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {notification.category === "security"
                        ? "security"
                        : notification.category === "notice"
                          ? "notice board"
                          : "workspace"}
                    </span>

                  </div>

                  <p className="mt-1 text-xs leading-5 text-slate-700 dark:text-slate-200">
                    {notification.message}
                  </p>

                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                    <Clock3 size={12} />

                    <time
                      dateTime={notification.created_at}
                      title={formatTimestamp(notification.created_at)}
                    >
                      {formatRelativeTime(notification.created_at)}
                    </time>
                  </p>

                  <div className="mt-2 flex flex-wrap gap-2">

                    {!notification.read_at && (
                      <button
                        type="button"
                        onClick={() =>
                          void onMarkRead(notification.id)
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                      >
                        <Check size={12} />
                        Mark read
                      </button>
                    )}

                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">

                  <button
                    type="button"
                    onClick={() =>
                      previewNotification(notification)
                    }
                    title="Preview notification"
                    aria-label={`Preview ${notification.title}`}
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-blue-950 dark:hover:text-blue-200"
                  >
                    <Eye size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(notification)}
                    title="Delete notification"
                    aria-label={`Delete notification: ${notification.title}`}
                    disabled={
                      deletingNotificationId === notification.id ||
                      bulkDeleting
                    }
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-rose-950 dark:hover:text-rose-300"
                  >
                    {deletingNotificationId === notification.id ? (
                      <LoaderCircle
                        size={15}
                        className="animate-spin"
                      />
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </button>

                </div>
              </li>
            );
          })}

        </ul>

      ) : (

        <div className="flex flex-1 items-center justify-center p-8">
          <EmptyState
            title="You're all caught up"
            detail={
              isAdmin
                ? "Security alerts, notices, and Student Affairs updates will appear here."
                : "Security alerts and university notices will appear here."
            }
            action={
              <span className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                <Bell size={14} />
                Alerts are kept for 15 days.
              </span>
            }
          />
        </div>

      )}

      {/* Footer */}
      <div className="bg-slate-50/70 dark:bg-slate-900">
        <Pagination
          page={currentPage}
          pageSize={NOTIFICATIONS_PER_PAGE}
          totalItems={visibleNotifications.length}
          itemLabel={visibleNotifications.length === 1 ? "alert" : "alerts"}
          onPageChange={setPage}
        />
        <p className="px-5 pb-3 text-[10px] text-slate-500 sm:px-8 dark:text-slate-400">
          Alerts are shown from the last 15 days.
        </p>
      </div>

      {/* Preview Modal */}
      {preview && (
        <NotificationPreview
          notification={preview}
          onClose={() => setPreview(null)}
        />
      )}

      {/* Single Delete Confirmation */}
      {deleteTarget && (
        <ConfirmDeleteDialog
          title="Delete notification?"
          message={
            <>
              “{deleteTarget.title}” will be permanently removed from
              your notification history.
            </>
          }
          busy={deletingNotificationId === deleteTarget.id}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => void confirmDeleteNotification()}
        />
      )}

      {/* Bulk Delete Confirmation */}
      {showBulkDeleteConfirm && (
        <ConfirmDeleteDialog
          title="Delete notifications?"
          message={
            <>
              You are about to permanently delete{" "}
              <strong>
                {selectedVisibleNotifications.length} selected
                notification(s)
              </strong>
              {" "}from this tab. This action cannot be undone.
            </>
          }
          busy={bulkDeleting}
          onClose={() => {
            if (!bulkDeleting) {
              setShowBulkDeleteConfirm(false);
            }
          }}
          onConfirm={() => void deleteSelectedNotifications()}
        />
      )}

    </section>
  );
}

// --------------------------------------------------
// Notification Preview Modal
// --------------------------------------------------

function NotificationPreview({
  notification,
  onClose,
}: {
  notification: NotificationRow;
  onClose: () => void;
}) {
  const {
    Icon,
    iconClass,
    bgClass,
  } = getNotificationIcon(notification);

  const expiryDate = parseISO(notification.created_at);

  const expiresAt = isValid(expiryDate)
    ? format(addDays(expiryDate, 15), "PPpp")
    : "15 days after it was received";

  return (
    <ModalFrame
      title="Notification details"
      onClose={onClose}
      width="max-w-[560px]"
    >
      <div className="space-y-5 p-5 sm:p-6">

        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">

          {/* Preview Notification Icon */}
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${bgClass} ${iconClass}`}
          >
            <Icon size={19} />
          </span>

          <div className="min-w-0 flex-1">

            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-300">
              {notification.category === "security"
                ? "Security alert"
                : notification.category === "notice"
                  ? "Notice board"
                  : "Workspace alert"}
            </p>

            <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
              {notification.title}
            </h3>

            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
              Received {formatRelativeTime(notification.created_at)}
            </p>

          </div>

          <span
            className={`mt-1 size-2 shrink-0 rounded-full ${
              notification.read_at
                ? "bg-slate-300"
                : "bg-blue-600"
            }`}
            aria-label={notification.read_at ? "Read" : "Unread"}
          />

        </div>

        <section>
          <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Details
          </h4>

          <p className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {notification.message}
          </p>
        </section>

        <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-800">

          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Event
            </dt>

            <dd className="mt-1 text-xs font-medium capitalize text-slate-800 dark:text-slate-100">
              {notification.event_type.replaceAll("_", " ")}
            </dd>
          </div>

          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Received
            </dt>

            <dd className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-100">
              {formatTimestamp(notification.created_at)}
            </dd>
          </div>

          <div className="sm:col-span-2">
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Stored until
            </dt>

            <dd className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-100">
              {expiresAt}
            </dd>
          </div>

        </dl>

        <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#10243a] px-4 text-xs font-semibold text-white transition hover:bg-[#183552] dark:bg-blue-700 dark:hover:bg-blue-600"
          >
            Close preview
          </button>
        </div>

      </div>
    </ModalFrame>
  );
}

// --------------------------------------------------
// Date formatting helpers
// --------------------------------------------------

function formatRelativeTime(value: string) {
  const date = parseISO(value);

  return isValid(date)
    ? formatDistanceToNow(date, { addSuffix: true })
    : "Recently";
}

function formatTimestamp(value: string) {
  const date = parseISO(value);

  return isValid(date)
    ? format(date, "PPpp")
    : "Unknown time";
}
