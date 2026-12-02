"use client";

import { ArrowRight, ArrowUpRight, Check, CircleDashed, Clock3, Fingerprint, ScanFace, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import { Avatar, StatusBadge } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, getUserById } from "@/lib/utils";
import type { TaskRow, UserRow } from "@/types";

type Props = {
  tasks: TaskRow[];
  users: UserRow[];
  loading: boolean;
  isAdmin: boolean;
  faceEnrolled: boolean;
  onCreateUser: () => void;
  onCreateTask: () => void;
  onOpenTask: (task: TaskRow) => void;
  onNavigateTasks: () => void;
  onNavigateUsers: () => void;
  onNavigateFace: () => void;
};

export default function OverviewPage({ tasks, users, loading, isAdmin, faceEnrolled, onCreateTask, onCreateUser, onOpenTask, onNavigateTasks, onNavigateUsers, onNavigateFace }: Props) {
  const userById = getUserById(users);
  const completedCount = tasks.filter((task) => task.status === "completed").length;
  const openCount = tasks.length - completedCount;
  const pendingCount = tasks.filter((task) => (task.status || "pending") === "pending").length;
  const progressCount = tasks.filter((task) => task.status === "in_progress").length;
  const createdLabel = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(new Date());

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <section className="relative isolate overflow-hidden rounded-[26px] border border-[#294463] bg-[#10243a] px-6 py-7 text-white shadow-[0_24px_60px_-38px_rgba(12,27,45,0.7)] sm:px-8 sm:py-9">
          <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-40" style={{ backgroundImage: "radial-gradient(circle at 78% 30%, rgba(96,165,250,.22), transparent 28%), linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)", backgroundSize: "auto, 34px 34px, 34px 34px" }} />
          <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-200"><span className="size-1.5 rounded-full bg-blue-400" /> DeepFaces <span className="text-white/30">/</span> Personal workspace</p>
          <h2 className="mt-5 max-w-2xl font-serif text-[34px] leading-[1.08] tracking-[-0.04em] sm:text-[44px]">Your identity,<br className="hidden sm:block" /> securely connected<span className="text-blue-400">.</span></h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-blue-100/75">Review your assigned work and manage your own face profile. Your workspace only shows records tied to your account.</p>
          <button type="button" onClick={onNavigateFace} className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-blue-400 px-4 text-xs font-bold text-[#0c1b2d] transition hover:bg-blue-300"><ScanFace size={15} /> {faceEnrolled ? "Update face profile" : "Enroll face profile"}<ArrowRight size={14} /></button>
        </section>
        <section aria-label="Personal workspace summary" className="grid gap-3 sm:grid-cols-3">
          <MetricCard index="01" label="Face profile" value={faceEnrolled ? 1 : 0} detail={faceEnrolled ? "enrolled and ready" : "enrollment needed"} icon={<Fingerprint size={18} />} onClick={onNavigateFace} />
          <MetricCard index="02" label="Open tasks" value={openCount} detail={`${pendingCount} pending · ${progressCount} in progress`} icon={<Clock3 size={18} />} onClick={onNavigateTasks} />
          <MetricCard index="03" label="Completed" value={completedCount} detail="tasks completed" icon={<ShieldCheck size={18} />} onClick={onNavigateTasks} />
        </section>
        <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-500">My work</p><h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-slate-900">Assigned tasks</h3></div><button type="button" onClick={onNavigateTasks} className="text-xs font-semibold text-blue-700 hover:text-blue-900">Open tasks <ArrowRight size={13} className="ml-1 inline" /></button></div>
          {tasks.length ? <div className="divide-y divide-slate-100">{tasks.slice(0, 5).map((task) => <button key={task.id} type="button" onClick={() => onOpenTask(task)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50 sm:px-6"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-[10px] text-slate-500">{String(task.id).padStart(2, "0")}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{task.title}</span><span className="mt-1 block truncate text-[10px] text-slate-500">{formatDate(task.created_at)}</span></span><StatusBadge status={task.status} /></button>)}</div> : <div className="px-6 py-8 text-sm text-slate-500">No tasks are assigned to your account yet.</div>}
          {loading && <div className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">Refreshing your workspace…</div>}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-[26px] border border-[#294463] bg-[#10243a] text-[#f4f7fb] shadow-[0_24px_60px_-38px_rgba(12,27,45,0.7)]">
        <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-40" style={{ backgroundImage: "radial-gradient(circle at 76% 38%, rgba(96,165,250,.2), transparent 26%), linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)", backgroundSize: "auto, 34px 34px, 34px 34px" }} />
        <div className="grid min-h-[330px] gap-4 px-6 py-7 sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)] lg:px-10 lg:py-9">
          <div className="flex flex-col justify-between">
            <div>
              <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-200"><span className="size-1.5 rounded-full bg-blue-400 shadow-[0_0_12px_rgba(96,165,250,.7)]" /> DeepFaces <span className="text-white/30">/</span> Identity intelligence</p>
              <h2 className="mt-5 max-w-[620px] font-serif text-[36px] leading-[1.05] tracking-[-0.045em] text-white sm:text-[46px]">A clear view of<br className="hidden sm:block" /> every identity<span className="text-blue-400">.</span></h2>
              <p className="mt-4 max-w-[510px] text-sm leading-6 text-[#b8c8da] sm:text-[15px]">Manage identity records and review work from one workspace. Enroll face profiles with guided head poses and keep human review visible to your team.</p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <button type="button" onClick={onCreateUser} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-400 px-4 text-xs font-bold text-[#0c1b2d] transition hover:bg-blue-300">Add identity <ArrowUpRight size={15} /></button>
                <button type="button" onClick={onNavigateTasks} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.035] px-4 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.08]">Review queue <ArrowRight size={14} /></button>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[10px] font-medium text-[#aab7ad]">
              {loading ? <span role="status" aria-label="Refreshing workspace data" className="inline-flex items-center gap-2"><span className="sr-only">Refreshing workspace data</span><Skeleton className="size-2 rounded-full bg-blue-300/40" /><Skeleton className="h-3 w-28 bg-white/10" /></span> : <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-blue-400" /> Records connected</span>}
              <span className="font-mono uppercase tracking-[0.12em]">{users.length.toString().padStart(2, "0")} registry records</span>
              <span>{createdLabel}</span>
            </div>
          </div>

          <FaceEnginePanel />
        </div>
      </section>

      <section aria-label="Workspace summary" className="grid gap-3 sm:grid-cols-3">
        <MetricCard index="01" label="Identity registry" value={users.length} detail={users.length === 1 ? "registered identity" : "registered identities"} icon={<Fingerprint size={18} />} onClick={onNavigateUsers} />
        <MetricCard index="02" label="Open reviews" value={openCount} detail={`${pendingCount} pending · ${progressCount} in progress`} icon={<Clock3 size={18} />} onClick={onNavigateTasks} />
        <MetricCard index="03" label="Resolved reviews" value={completedCount} detail="completed in this workspace" icon={<ShieldCheck size={18} />} onClick={onNavigateTasks} />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(330px,.75fr)]">
        <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-500">Operational work</p><h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-slate-900">Review queue</h3></div>
            <button type="button" onClick={onNavigateTasks} className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 transition hover:text-blue-900">View queue <ArrowRight size={14} /></button>
          </div>
          {tasks.length ? (
            <div className="divide-y divide-[#f0f1ec]">
              {tasks.slice(0, 5).map((task) => {
                const owner = userById.get(task.user_id);
                return <button key={task.id} type="button" onClick={() => onOpenTask(task)} className="group flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50 sm:px-6">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-[10px] text-slate-500">{String(task.id).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold text-slate-800 group-hover:text-slate-950">{task.title}</span><span className="mt-1 block truncate text-[11px] text-slate-500">{owner?.name || "Identity not found"}<span className="px-1.5 text-slate-300">/</span>{formatDate(task.created_at)}</span></span>
                  <StatusBadge status={task.status} />
                </button>;
              })}
            </div>
          ) : (
            <div className="px-6 py-9 sm:px-8">
              <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><CircleDashed size={19} /></div>
              <h4 className="mt-4 text-sm font-semibold text-slate-800">The queue is clear</h4>
              <p className="mt-1.5 max-w-[390px] text-xs leading-5 text-slate-500">Create a review item to track an identity check, follow-up, or manual verification step.</p>
              <button type="button" onClick={onCreateTask} className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900">Create a review item <ArrowRight size={14} /></button>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-[10px] text-slate-500 sm:px-6"><span>{tasks.length} {tasks.length === 1 ? "item" : "items"} total</span><span className="font-mono uppercase tracking-[0.12em]">Sorted by newest</span></div>
        </div>

        <div className="space-y-5">
          <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-slate-500">Directory</p><h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-slate-900">Identity registry</h3></div><button type="button" onClick={onNavigateUsers} aria-label="Open identity registry" className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"><ArrowUpRight size={16} /></button></div>
            {users.length ? <div className="divide-y divide-slate-100">{users.slice(0, 4).map((user) => <button key={user.id} type="button" onClick={onNavigateUsers} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50 sm:px-6"><Avatar user={user} size="small" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{user.name}</span><span className="mt-0.5 block truncate text-[10px] text-slate-500">{user.email}</span></span><span className="font-mono text-[9px] text-slate-400">ID-{String(user.id).padStart(3, "0")}</span></button>)}</div> : <div className="px-5 py-7 sm:px-6"><UsersRound size={18} className="text-slate-400" /><p className="mt-3 text-xs font-semibold text-slate-800">No identities registered</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Add a person to start building the directory.</p><button type="button" onClick={onNavigateUsers} className="mt-3 text-xs font-bold text-blue-700 hover:text-blue-900">Open registry <ArrowRight size={13} className="ml-1 inline" /></button></div>}
          </div>

          <div className="rounded-[22px] border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
            <div className="flex items-start gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm"><Sparkles size={16} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold text-slate-800">Face enrollment</h3><span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white/70 px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-600"><span className="size-1.5 rounded-full bg-blue-400" /> Python · DeepFace</span></div><p className="mt-2 text-[11px] leading-5 text-slate-600">Five validated camera poses produce five normalized Facenet512 embeddings. Face matching is a separate next step.</p></div></div>
            <div className="mt-4 grid grid-cols-3 divide-x divide-blue-100 border-t border-blue-100 pt-3 text-center">
              <Capability label="Compare" /><Capability label="Search" /><Capability label="Detect" />
            </div>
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
        <div className="absolute size-[206px] rounded-full border border-blue-400/10" />
        <div className="absolute size-[166px] rounded-full border border-dashed border-blue-400/15" />
        <div className="absolute size-[126px] rounded-full border border-blue-400/20" />
        <div className="absolute size-[88px] rounded-full bg-blue-400/[0.08] blur-xl" />
        <svg aria-hidden="true" viewBox="0 0 160 180" className="relative h-[170px] w-[150px] text-blue-300">
          <path d="M80 20c-24 0-41 18-41 44v21c0 32 18 57 41 57s41-25 41-57V64c0-26-17-44-41-44Z" fill="none" stroke="currentColor" strokeOpacity=".8" strokeWidth="1.4" />
          <path d="M48 58c13-23 50-31 69-7M62 88h12m24 0h12M70 117c6 5 14 5 20 0" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M29 44V26h18M113 26h18v18M29 136v18h18m66 0h18v-18" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          <path d="M29 89h102" stroke="currentColor" strokeOpacity=".25" strokeDasharray="3 5" />
        </svg>
        <span className="absolute left-0 top-1/2 h-px w-full bg-gradient-to-r from-transparent via-blue-300/50 to-transparent" />
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#10243a] px-2.5 py-1 font-mono text-[8px] tracking-[0.16em] text-slate-300">SIGNAL MAP · PREVIEW</span>
      </div>
      <div className="absolute left-4 top-4 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-300"><ScanFace size={14} className="text-blue-300" /> Model service</div>
      <div className="absolute right-4 top-4 rounded-full border border-blue-300/20 bg-blue-300/[0.08] px-2 py-1 font-mono text-[8px] uppercase tracking-[0.12em] text-blue-200">Pose enrollment</div>
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between border-t border-white/10 pt-3"><div><p className="font-mono text-[8px] uppercase tracking-[0.18em] text-slate-400">Profile model</p><p className="mt-1 text-[11px] font-semibold text-slate-100">Facenet512 enrollment</p></div><span className="font-mono text-[9px] text-slate-400">POST /face/enroll</span></div>
    </div>
  );
}

function MetricCard({ index, label, value, detail, icon, onClick }: { index: string; label: string; value: number; detail: string; icon: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group rounded-[20px] border border-slate-200 bg-white p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_12px_28px_-20px_rgba(30,64,175,.25)] sm:p-6">
      <div className="flex items-center justify-between"><span className="font-mono text-[9px] font-semibold tracking-[0.16em] text-slate-400">{index} <span className="px-1 text-slate-300">/</span> {label.toUpperCase()}</span><span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition group-hover:bg-blue-100">{icon}</span></div>
      <div className="mt-5 flex items-end justify-between gap-3"><span className="font-serif text-[38px] leading-none tracking-[-0.05em] text-slate-900">{value.toString().padStart(2, "0")}</span><span className="mb-0.5 text-right text-[10px] leading-4 text-slate-500">{detail}</span></div>
    </button>
  );
}

function Capability({ label }: { label: string }) {
  return <div className="flex items-center justify-center gap-1.5 text-[9px] font-semibold text-slate-600"><span className="size-1 rounded-full bg-blue-400" />{label}</div>;
}
