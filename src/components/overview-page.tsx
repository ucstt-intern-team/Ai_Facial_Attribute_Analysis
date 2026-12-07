"use client";

import { ArrowRight, ArrowUpRight, Bell, Building2, Fingerprint, ScanFace, ShieldAlert, Sparkles, UsersRound } from "lucide-react";
import { Avatar } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import type { NotificationRow, UserRow } from "@/types";
import { formatDate } from "@/lib/utils";

type Props = {
  notifications: NotificationRow[];
  users: UserRow[];
  loading: boolean;
  isAdmin: boolean;
  faceEnrolled: boolean;
  onCreateUser: () => void;
  onNavigateNotifications: () => void;
  onNavigateUsers: () => void;
  onNavigateFace: () => void;
};

export default function OverviewPage({ notifications, users, loading, isAdmin, faceEnrolled, onCreateUser, onNavigateNotifications, onNavigateUsers, onNavigateFace }: Props) {
  const unreadCount = notifications.filter((notification) => !notification.read_at).length;
  const securityCount = notifications.filter((notification) => notification.category === "security").length;
  const workspaceCount = notifications.filter((notification) => notification.category === "workspace").length;
  const createdLabel = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(new Date());

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-[26px] border border-[#294463] bg-[#10243a] text-[#f4f7fb] shadow-[0_24px_60px_-38px_rgba(12,27,45,0.7)]">
        <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-40" style={{ backgroundImage: "radial-gradient(circle at 76% 38%, rgba(96,165,250,.2), transparent 26%), linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)", backgroundSize: "auto, 34px 34px, 34px 34px" }} />
        <div className="grid min-h-[330px] gap-4 px-6 py-7 sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)] lg:px-10 lg:py-9">
          <div className="flex flex-col justify-between">
            <div>
              <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-200"><span className="size-1.5 rounded-full bg-blue-400" /> DeepFaces <span className="text-white/30">/</span> {isAdmin ? "Identity intelligence" : "Personal workspace"}</p>
              <h2 className="mt-5 max-w-[620px] font-serif text-[36px] leading-[1.05] tracking-[-0.045em] text-white sm:text-[46px]">{isAdmin ? <>A clear view of<br className="hidden sm:block" /> every identity</> : <>Your identity,<br className="hidden sm:block" /> securely connected</>}<span className="text-blue-400">.</span></h2>
              <p className="mt-4 max-w-[510px] text-sm leading-6 text-[#b8c8da] sm:text-[15px]">{isAdmin ? "Manage identity records, guided face enrollment, and security activity from one workspace." : "Manage your face profile and stay informed about security and workspace activity linked to your account."}</p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                {isAdmin && <button type="button" onClick={onCreateUser} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-400 px-4 text-xs font-bold text-[#0c1b2d] transition hover:bg-blue-300">Add identity <ArrowUpRight size={15} /></button>}
                <button type="button" onClick={onNavigateNotifications} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.035] px-4 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.08]"><Bell size={14} /> View notifications <ArrowRight size={14} /></button>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[10px] font-medium text-[#aab7ad]">
              {loading ? <span role="status" className="inline-flex items-center gap-2"><Skeleton className="size-2 rounded-full bg-blue-300/40" /><Skeleton className="h-3 w-28 bg-white/10" /></span> : <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-blue-400" /> Records connected</span>}
              <span className="font-mono uppercase tracking-[0.12em]">{users.length.toString().padStart(2, "0")} registry records</span>
              <span>{createdLabel}</span>
            </div>
          </div>
          <FaceEnginePanel />
        </div>
      </section>

      <section aria-label="Workspace summary" className="grid gap-3 sm:grid-cols-3">
        <MetricCard index="01" label={isAdmin ? "Identity registry" : "Your face profile"} value={isAdmin ? users.length : Number(faceEnrolled)} detail={isAdmin ? (users.length === 1 ? "registered identity" : "registered identities") : faceEnrolled ? "enrolled and ready" : "enrollment needed"} icon={isAdmin ? <Fingerprint size={18} /> : <ScanFace size={18} />} onClick={isAdmin ? onNavigateUsers : onNavigateFace} />
        <MetricCard index="02" label="Unread alerts" value={unreadCount} detail="security and workspace" icon={<Bell size={18} />} onClick={onNavigateNotifications} />
        <MetricCard index="03" label="Security events" value={securityCount} detail={`${workspaceCount} workspace alerts`} icon={<ShieldAlert size={18} />} onClick={onNavigateNotifications} />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(330px,.75fr)]">
        <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-500">Recent activity</p><h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-slate-900">Security and workspace alerts</h3></div>
            <button type="button" onClick={onNavigateNotifications} className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 transition hover:text-blue-900">View all <ArrowRight size={14} /></button>
          </div>
          {notifications.length ? (
            <div className="divide-y divide-slate-100">
              {notifications.slice(0, 5).map((notification) => {
                const Icon = notification.category === "security" ? ShieldAlert : Building2;
                return <button key={notification.id} type="button" onClick={onNavigateNotifications} className="flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-slate-50 sm:px-6">
                  <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${notification.category === "security" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"}`}><Icon size={16} /></span>
                  <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="truncate text-xs font-semibold text-slate-800">{notification.title}</span>{!notification.read_at && <span className="size-1.5 shrink-0 rounded-full bg-blue-600" />}</span><span className="mt-1 block truncate text-[11px] text-slate-500">{notification.message}</span><span className="mt-1 block text-[10px] text-slate-400">{formatDate(notification.created_at)}</span></span>
                </button>;
              })}
            </div>
          ) : (
            <div className="px-6 py-10 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Bell size={18} /></div>
              <h4 className="mt-3 text-sm font-semibold text-slate-800">{loading ? "Loading activity" : "No alerts yet"}</h4>
              <p className="mt-1.5 text-xs leading-5 text-slate-500">{loading ? "Your latest alerts will appear here." : "Login, profile, face enrollment, and identity events will be recorded here."}</p>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-[10px] text-slate-500 sm:px-6"><span>{notifications.length} saved {notifications.length === 1 ? "alert" : "alerts"}</span><span className="font-mono uppercase tracking-[0.12em]">Newest first</span></div>
        </div>

        <div className="space-y-5">
          {isAdmin && <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-500">Directory</p><h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-slate-900">Identity registry</h3></div><button type="button" onClick={onNavigateUsers} aria-label="Open identity registry" className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"><ArrowUpRight size={16} /></button></div>
            {users.length ? <div className="divide-y divide-slate-100">{users.slice(0, 4).map((user) => <button key={user.id} type="button" onClick={onNavigateUsers} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50 sm:px-6"><Avatar user={user} size="small" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{user.name}</span><span className="mt-0.5 block truncate text-[10px] text-slate-500">{user.email}</span></span><span className="font-mono text-[9px] text-slate-400">ID-{String(user.id).padStart(3, "0")}</span></button>)}</div> : <div className="px-5 py-7 sm:px-6"><UsersRound size={18} className="text-slate-400" /><p className="mt-3 text-xs font-semibold text-slate-800">No identities registered</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Add a person to start building the directory.</p></div>}
          </div>}
          <div className="rounded-[22px] border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
            <div className="flex items-start gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm"><Sparkles size={16} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold text-slate-800">Face enrollment</h3><span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white/70 px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-600"><span className="size-1.5 rounded-full bg-blue-400" /> Python · DeepFace</span></div><p className="mt-2 text-[11px] leading-5 text-slate-600">Guided camera poses create face templates for identity verification. Re-enroll when your profile needs updating.</p></div></div>
            <button type="button" onClick={onNavigateFace} className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900">{faceEnrolled ? "Update face profile" : "Enroll face profile"}<ArrowRight size={14} /></button>
          </div>
        </div>
      </section>
    </div>
  );
}

function FaceEnginePanel() {
  return (
    <div className="relative flex min-h-[250px] items-center justify-center overflow-hidden rounded-[20px] border border-white/10 bg-[#0a1828]/70 p-5 sm:min-h-[265px]">
      <div aria-hidden="true" className="absolute inset-0 opacity-50" style={{ backgroundImage: "radial-gradient(circle, rgba(96,165,250,.2) 1px, transparent 1.5px)", backgroundSize: "17px 17px", maskImage: "radial-gradient(ellipse at center, black 5%, transparent 72%)" }} />
      <div className="relative flex size-[220px] items-center justify-center">
        <div className="absolute size-[206px] rounded-full border border-blue-400/10" /><div className="absolute size-[166px] rounded-full border border-dashed border-blue-400/15" /><div className="absolute size-[126px] rounded-full border border-blue-400/20" /><div className="absolute size-[88px] rounded-full bg-blue-400/[0.08] blur-xl" />
        <svg aria-hidden="true" viewBox="0 0 160 180" className="relative h-[170px] w-[150px] text-blue-300"><path d="M80 20c-24 0-41 18-41 44v21c0 32 18 57 41 57s41-25 41-57V64c0-26-17-44-41-44Z" fill="none" stroke="currentColor" strokeOpacity=".8" strokeWidth="1.4" /><path d="M48 58c13-23 50-31 69-7M62 88h12m24 0h12M70 117c6 5 14 5 20 0" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" /><path d="M29 44V26h18M113 26h18v18M29 136v18h18m66 0h18v-18" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" /><path d="M29 89h102" stroke="currentColor" strokeOpacity=".25" strokeDasharray="3 5" /></svg>
        <span className="absolute left-0 top-1/2 h-px w-full bg-gradient-to-r from-transparent via-blue-300/50 to-transparent" /><span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#10243a] px-2.5 py-1 font-mono text-[8px] tracking-[0.16em] text-slate-300">SIGNAL MAP · PREVIEW</span>
      </div>
      <div className="absolute left-4 top-4 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-300"><ScanFace size={14} className="text-blue-300" /> Model service</div>
      <div className="absolute right-4 top-4 rounded-full border border-blue-300/20 bg-blue-300/[0.08] px-2 py-1 font-mono text-[8px] uppercase tracking-[0.12em] text-blue-200">Pose enrollment</div>
      <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between border-t border-white/10 pt-3"><div><p className="font-mono text-[8px] uppercase tracking-[0.18em] text-slate-400">Profile models</p><p className="mt-1 text-[11px] font-semibold text-slate-100">Facenet512 + ArcFace</p></div><span className="font-mono text-[9px] text-slate-400">POST /face/enroll</span></div>
    </div>
  );
}

function MetricCard({ index, label, value, detail, icon, onClick }: { index: string; label: string; value: number; detail: string; icon: React.ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="group rounded-[20px] border border-slate-200 bg-white p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_12px_28px_-20px_rgba(30,64,175,.25)] sm:p-6"><div className="flex items-center justify-between"><span className="font-mono text-[9px] font-semibold tracking-[0.16em] text-slate-400">{index} <span className="px-1 text-slate-300">/</span> {label.toUpperCase()}</span><span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition group-hover:bg-blue-100">{icon}</span></div><div className="mt-5 flex items-end justify-between gap-3"><span className="font-serif text-[38px] leading-none tracking-[-0.05em] text-slate-900">{value.toString().padStart(2, "0")}</span><span className="mb-0.5 text-right text-[10px] leading-4 text-slate-500">{detail}</span></div></button>;
}
