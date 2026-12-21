
"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  ContactRound,
  Fingerprint,
  ScanFace,
  ShieldAlert,
  Sparkles,
  UserRoundSearch,
  UsersRound,
} from "lucide-react";

import { Avatar } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";
import { useWorkspacePage } from "../_components/workspace-page-context";

export default function HomePage() {
  const {
    notifications,
    users,
    loading,
    role,
    faceEnrolledAt,
    onNavigate,
  } = useWorkspacePage();

  const isAdmin = role === "admin";
  const faceEnrolled = Boolean(faceEnrolledAt);

  const onNavigateNotifications = () => onNavigate("notifications");
  const onNavigateUsers = () => onNavigate("users");
  const onNavigateFace = () => onNavigate("face");

  const unreadCount = notifications.filter(
    (notification) => !notification.read_at
  ).length;

  const securityCount = notifications.filter(
    (notification) => notification.category === "security"
  ).length;

  const workspaceCount = notifications.filter(
    (notification) => notification.category === "workspace"
  ).length;

  const createdLabel = new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6">

      {/* Dashboard Hero */}
      <section className="relative isolate overflow-hidden rounded-[26px] border border-slate-200 bg-white text-slate-900 shadow-[0_24px_60px_-38px_rgba(12,27,45,0.18)] transition-colors dark:border-[#294463] dark:bg-[#10243a] dark:text-[#f4f7fb] dark:shadow-[0_24px_60px_-38px_rgba(12,27,45,0.7)]">

        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-40 dark:opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 76% 38%, rgba(96,165,250,.2), transparent 26%), linear-gradient(rgba(30,64,175,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(30,64,175,.035) 1px, transparent 1px)",
            backgroundSize: "auto, 34px 34px, 34px 34px",
          }}
        />

        <div className="grid min-h-[330px] gap-4 px-6 py-7 sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)] lg:px-10 lg:py-9">

          <div className="flex flex-col justify-between">

            <div>
              <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-200">
                <span className="size-1.5 rounded-full bg-blue-500 dark:bg-blue-400" />
                FaceBridge
                <span className="text-slate-300 dark:text-white/30">/</span>
                Dashboard
              </p>

              <h2 className="mt-5 max-w-[620px] font-serif text-[36px] leading-[1.05] tracking-[-0.045em] text-slate-900 dark:text-white sm:text-[46px]">
                Your workspace,
                <br className="hidden sm:block" />
                at a glance
                <span className="text-blue-600 dark:text-blue-400">.</span>
              </h2>

              <p className="mt-4 max-w-[510px] text-sm leading-6 text-slate-600 dark:text-[#b8c8da] sm:text-[15px]">
                {isAdmin
                  ? "Review user access, face enrollment, and security activity across your workspace."
                  : "Check your face profile, open the recognition tools, and stay up to date with account alerts."}
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">

                <button
                  type="button"
                  onClick={() => onNavigate("search")}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white transition hover:bg-blue-700 dark:bg-blue-400 dark:text-[#0c1b2d] dark:hover:bg-blue-300"
                >
                  Open recognition
                  <ArrowUpRight size={15} />
                </button>

                <button
                  type="button"
                  onClick={onNavigateNotifications}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 dark:border-white/15 dark:bg-white/[0.035] dark:text-white dark:hover:border-white/30 dark:hover:bg-white/[0.08]"
                >
                  <Bell size={14} />
                  View notifications
                  <ArrowRight size={14} />
                </button>

              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-4 text-[10px] font-medium text-slate-500 dark:border-white/10 dark:text-[#aab7ad]">

              {loading ? (
                <span role="status" className="inline-flex items-center gap-2">
                  <Skeleton className="size-2 rounded-full bg-blue-300/40" />
                  <Skeleton className="h-3 w-28 bg-slate-200 dark:bg-white/10" />
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-blue-500 dark:bg-blue-400" />
                  Workspace ready
                </span>
              )}

              <span className="font-mono uppercase tracking-[0.12em]">
                {isAdmin
                  ? `${users.length.toString().padStart(2, "0")} registered users`
                  : faceEnrolled
                    ? "Face profile enrolled"
                    : "Face profile not enrolled"}
              </span>

              <span>{createdLabel}</span>

            </div>
          </div>

          <WorkspaceToolsPanel
            onNavigate={onNavigate}
            faceEnrolled={faceEnrolled}
          />

        </div>
      </section>

      {/* Workspace Summary */}
      <section aria-label="Workspace summary" className="grid gap-3 sm:grid-cols-3">

        <MetricCard
          index="01"
          label={isAdmin ? "User registry" : "Your face profile"}
          value={isAdmin ? users.length : Number(faceEnrolled)}
          detail={
            isAdmin
              ? users.length === 1
                ? "registered user"
                : "registered users"
              : faceEnrolled
                ? "enrolled and ready"
                : "enrollment needed"
          }
          icon={
            isAdmin
              ? <ContactRound size={18} />
              : <ScanFace size={18} />
          }
          onClick={isAdmin ? onNavigateUsers : onNavigateFace}
        />

        <MetricCard
          index="02"
          label="Unread alerts"
          value={unreadCount}
          detail="security and workspace"
          icon={<Bell size={18} />}
          onClick={onNavigateNotifications}
        />

        <MetricCard
          index="03"
          label="Security events"
          value={securityCount}
          detail={`${workspaceCount} workspace alerts`}
          icon={<ShieldAlert size={18} />}
          onClick={onNavigateNotifications}
        />

      </section>

      {/* Recent Activity and User Registry */}
      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(330px,.75fr)]">

        {/* Recent Activity */}
        <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white transition-colors dark:border-slate-700 dark:bg-[#111c2e]">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-700 sm:px-6">

            <div>
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-500 dark:text-slate-400">
                Recent activity
              </p>

              <h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-white">
                Security and workspace alerts
              </h3>
            </div>

            <button
              type="button"
              onClick={onNavigateNotifications}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 transition hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-200"
            >
              View all
              <ArrowRight size={14} />
            </button>

          </div>

          {notifications.length ? (

            <div className="divide-y divide-slate-100 dark:divide-slate-700">

              {notifications.slice(0, 5).map((notification) => {

                const Icon =
                  notification.category === "security"
                    ? ShieldAlert
                    : Building2;

                return (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={onNavigateNotifications}
                    className="flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/70 sm:px-6"
                  >

                    <span
                      className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${
                        notification.category === "security"
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                          : "bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300"
                      }`}
                    >
                      <Icon size={16} />
                    </span>

                    <span className="min-w-0 flex-1">

                      <span className="flex items-center gap-2">

                        <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {notification.title}
                        </span>

                        {!notification.read_at && (
                          <span className="size-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
                        )}

                      </span>

                      <span className="mt-1 block truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {notification.message}
                      </span>

                      <span className="mt-1 block text-[10px] text-slate-400 dark:text-slate-500">
                        {formatDate(notification.created_at)}
                      </span>

                    </span>

                  </button>
                );
              })}

            </div>

          ) : (

            <div className="px-6 py-10 text-center">

              <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300">
                <Bell size={18} />
              </div>

              <h4 className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                {loading ? "Loading activity" : "No alerts yet"}
              </h4>

              <p className="mt-1.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                {loading
                  ? "Your latest alerts will appear here."
                  : "Login, profile, face enrollment, and identity events will be recorded here."}
              </p>

            </div>

          )}

          {/* Activity Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-[10px] text-slate-500 dark:border-slate-700 dark:bg-[#0c1727] dark:text-slate-400 sm:px-6">

            <span>
              {notifications.length} saved{" "}
              {notifications.length === 1 ? "alert" : "alerts"}
            </span>

            <span className="font-mono uppercase tracking-[0.12em]">
              Newest first
            </span>

          </div>

        </div>

        {/* Right Side */}
        <div className="space-y-5">

          {/* User Registry - Admin Only */}
          {isAdmin && (

            <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white transition-colors dark:border-slate-700 dark:bg-[#111c2e]">

              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-700 sm:px-6">

                <div>
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-500 dark:text-slate-400">
                    Directory
                  </p>

                  <h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-white">
                    User registry
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={onNavigateUsers}
                  aria-label="Open user registry"
                  className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-blue-400/10 dark:hover:text-blue-300"
                >
                  <ArrowUpRight size={16} />
                </button>

              </div>

              {users.length ? (

                <div className="divide-y divide-slate-100 dark:divide-slate-700">

                  {users.slice(0, 4).map((user) => (

                    <button
                      key={user.id}
                      type="button"
                      onClick={onNavigateUsers}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/70 sm:px-6"
                    >

                      <Avatar user={user} size="small" />

                      <span className="min-w-0 flex-1">

                        <span className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {user.name}
                        </span>

                        <span className="mt-0.5 block truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {user.email}
                        </span>

                      </span>

                      <span className="font-mono text-[9px] text-slate-400 dark:text-slate-500">
                        ID-{String(user.id).padStart(3, "0")}
                      </span>

                    </button>

                  ))}

                </div>

              ) : (

                <div className="px-5 py-7 sm:px-6">

                  <UsersRound size={18} className="text-slate-400 dark:text-slate-500" />

                  <p className="mt-3 text-xs font-semibold text-slate-800 dark:text-slate-100">
                    No users to display
                  </p>

                  <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                    The user directory is currently empty.
                  </p>

                </div>

              )}

            </div>

          )}

          {/* Face Enrollment */}
          <div className="rounded-[22px] border border-blue-100 bg-blue-50/70 p-5 transition-colors dark:border-[#294463] dark:bg-[#14243a] sm:p-6">

            <div className="flex items-start gap-3">

              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm dark:bg-[#203a58] dark:text-blue-300">
                <Sparkles size={16} />
              </span>

              <div className="min-w-0 flex-1">

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <h3 className="text-xs font-bold text-slate-800 dark:text-white">
                    Face enrollment
                  </h3>

                </div>

                <p className="mt-2 text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                  Guided camera poses create face templates for identity verification.
                  Re-enroll when your profile needs updating.
                </p>

              </div>

            </div>

            <button
              type="button"
              onClick={onNavigateFace}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 transition hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-200"
            >
              {faceEnrolled ? "Update face profile" : "Enroll face profile"}
              <ArrowRight size={14} />
            </button>

          </div>

        </div>

      </section>

    </div>
  );
}


/* Workspace Tools Panel */

function WorkspaceToolsPanel({
  onNavigate,
  faceEnrolled,
}: {
  onNavigate: (tab: "search" | "face-matching" | "face") => void;
  faceEnrolled: boolean;
}) {

  const tools = [
    {
      title: "Recognition",
      detail: "Detect faces in a camera capture or photo.",
      icon: ScanFace,
      tab: "search" as const,
    },
    {
      title: "Face matching",
      detail: "Compare a face with your enrolled profile.",
      icon: UserRoundSearch,
      tab: "face-matching" as const,
    },
    {
      title: "Face enrollment",
      detail: faceEnrolled
        ? "Review or update your face profile."
        : "Create a face profile for your account.",
      icon: Fingerprint,
      tab: "face" as const,
    },
  ];

  return (

    <div className="relative overflow-hidden rounded-[20px] border border-slate-200 bg-slate-50 p-5 transition-colors dark:border-white/10 dark:bg-[#0a1828]/70 sm:p-6">

      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(96,165,250,.2) 1px, transparent 1.5px)",
          backgroundSize: "17px 17px",
          maskImage:
            "radial-gradient(ellipse at top right, black 5%, transparent 72%)",
        }}
      />

      <div className="relative">

        <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-200">
          Workspace tools
        </p>

        <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
          Start with a task
        </h3>

        <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
          Open a tool to manage or review your face profile.
        </p>

        <div className="mt-5 space-y-2">

          {tools.map(({ title, detail, icon: Icon, tab }) => (

            <button
              key={tab}
              type="button"
              onClick={() => onNavigate(tab)}
              className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 text-left transition hover:border-blue-300 hover:bg-blue-50/50 dark:border-white/10 dark:bg-white/[0.035] dark:hover:border-blue-300/30 dark:hover:bg-white/[0.08]"
            >

              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-300/10 dark:text-blue-200">
                <Icon size={17} />
              </span>

              <span className="min-w-0 flex-1">

                <span className="block text-xs font-semibold text-slate-900 dark:text-white">
                  {title}
                </span>

                <span className="mt-0.5 block text-[10px] leading-4 text-slate-500 dark:text-slate-300">
                  {detail}
                </span>

              </span>

              <ArrowRight
                size={14}
                className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600 dark:text-slate-400 dark:group-hover:text-blue-200"
              />

            </button>

          ))}

        </div>

      </div>

    </div>
  );
}


/* Metric Card */

function MetricCard({
  index,
  label,
  value,
  detail,
  icon,
  onClick,
}: {
  index: string;
  label: string;
  value: number;
  detail: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {

  return (

    <button
      type="button"
      onClick={onClick}
      className="group rounded-[20px] border border-slate-200 bg-white p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_12px_28px_-20px_rgba(30,64,175,.25)] dark:border-slate-700 dark:bg-[#111c2e] dark:hover:border-blue-400/40 dark:hover:bg-[#15243a] sm:p-6"
    >

      <div className="flex items-center justify-between">

        <span className="font-mono text-[9px] font-semibold tracking-[0.16em] text-slate-400 dark:text-slate-500">
          {index}
          <span className="px-1 text-slate-300 dark:text-slate-600">/</span>
          {label.toUpperCase()}
        </span>

        <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition group-hover:bg-blue-100 dark:bg-blue-400/10 dark:text-blue-300 dark:group-hover:bg-blue-400/20">
          {icon}
        </span>

      </div>

      <div className="mt-5 flex items-end justify-between gap-3">

        <span className="font-serif text-[38px] leading-none tracking-[-0.05em] text-slate-900 dark:text-white">
          {value.toString().padStart(2, "0")}
        </span>

        <span className="mb-0.5 text-right text-[10px] leading-4 text-slate-500 dark:text-slate-400">
          {detail}
        </span>

      </div>

    </button>

  );
}
