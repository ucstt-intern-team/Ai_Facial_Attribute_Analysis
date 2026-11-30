"use client";

import { ArrowRight, CheckCheck, CheckSquare2, Clock3, ClipboardList, Sparkles, UsersRound } from "lucide-react";
import { Avatar, EmptyState, PrimaryButton, ProgressLine, RecentTaskIcon, StatCard, StatusBadge } from "@/components/ui";
import { formatDate, getUserById } from "@/lib/utils";
import type { TaskRow, UserRow } from "@/types";

type Props = {
  tasks: TaskRow[];
  users: UserRow[];
  onCreateTask: () => void;
  onOpenTask: (task: TaskRow) => void;
  onNavigateUsers: () => void;
};

export default function OverviewPage({ tasks, users, onCreateTask, onOpenTask, onNavigateUsers }: Props) {
  const userById = getUserById(users);
  const completedCount = tasks.filter((task) => task.status === "completed").length;
  const pendingCount = tasks.filter((task) => (task.status || "pending") === "pending").length;
  const inProgressCount = tasks.filter((task) => task.status === "in_progress").length;
  const completionRate = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total tasks" value={tasks.length} detail="Across your workspace" icon={<ClipboardList size={18} />} color="violet" />
        <StatCard label="Completed" value={completedCount} detail={`${completionRate}% of all tasks`} icon={<CheckCheck size={18} />} color="emerald" />
        <StatCard label="In progress" value={inProgressCount} detail="Being worked on now" icon={<Clock3 size={18} />} color="sky" />
        <StatCard label="Team members" value={users.length} detail="In your user directory" icon={<UsersRound size={18} />} color="amber" />
      </section>

      <section className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6"><div><h3 className="text-sm font-semibold text-slate-900">Recent tasks</h3><p className="mt-1 text-xs text-slate-400">The latest work in your workspace</p></div><span className="text-xs font-medium text-slate-400">Latest {Math.min(tasks.length, 5)}</span></div>
          {tasks.length ? <div className="divide-y divide-slate-100">{tasks.slice(0, 5).map((task) => {
            const owner = userById.get(task.user_id);
            return <button key={task.id} type="button" onClick={() => onOpenTask(task)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50 sm:px-6"><span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${task.status === "completed" ? "bg-emerald-50 text-emerald-600" : task.status === "in_progress" ? "bg-sky-50 text-sky-600" : "bg-amber-50 text-amber-600"}`}><RecentTaskIcon status={task.status} /></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{task.title}</span><span className="mt-1 block truncate text-[11px] text-slate-400">{owner?.name || "Unassigned user"} <span className="px-1">·</span> {formatDate(task.created_at)}</span></span><StatusBadge status={task.status} /></button>;
          })}</div> : <EmptyState title="No tasks yet" detail="Add your first task to start keeping work organized." action={<PrimaryButton onClick={onCreateTask}><CheckSquare2 size={15} /> Add a task</PrimaryButton>} />}
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 sm:p-6">
            <div className="flex items-start justify-between"><div><h3 className="text-sm font-semibold text-slate-900">Task progress</h3><p className="mt-1 text-xs text-slate-400">Status breakdown</p></div><span className="rounded-lg bg-violet-50 p-2 text-violet-600"><CheckSquare2 size={17} /></span></div>
            <div className="mt-6 flex items-end justify-between"><div><span className="text-3xl font-semibold tracking-tight text-slate-900">{completionRate}%</span><span className="ml-1.5 text-xs text-slate-400">complete</span></div><span className="text-xs text-slate-500">{tasks.length} total</span></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${completionRate}%` }} /></div>
            <div className="mt-5 space-y-3"><ProgressLine label="Completed" count={completedCount} total={tasks.length} color="bg-emerald-500" /><ProgressLine label="In progress" count={inProgressCount} total={tasks.length} color="bg-sky-500" /><ProgressLine label="Pending" count={pendingCount} total={tasks.length} color="bg-amber-400" /></div>
          </div>
          <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 sm:p-6"><div className="flex items-start gap-3"><div className="rounded-xl bg-white p-2.5 text-violet-600 shadow-sm"><Sparkles size={18} /></div><div className="flex-1"><h3 className="text-sm font-semibold text-slate-900">Keep the momentum</h3><p className="mt-1.5 text-xs leading-5 text-slate-500">{pendingCount ? `You have ${pendingCount} ${pendingCount === 1 ? "task" : "tasks"} waiting to get started.` : "Your task list is clear. Add something new to keep moving."}</p><button type="button" onClick={onCreateTask} className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:text-violet-900">Create a task <ArrowRight size={14} /></button></div></div></div>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/20 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-slate-900">Your team</h3><p className="mt-1 text-xs text-slate-400">People in your workspace</p></div><button type="button" onClick={onNavigateUsers} className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900">Manage users <ArrowRight size={14} /></button></div>
        {users.length ? <div className="mt-5 flex flex-wrap gap-3">{users.slice(0, 6).map((user) => <div key={user.id} className="flex min-w-[190px] flex-1 items-center gap-3 rounded-xl border border-slate-100 px-3 py-3"><Avatar user={user} size="small" /><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{user.name}</p><p className="mt-0.5 truncate text-[11px] text-slate-400">{user.email}</p></div></div>)}</div> : <p className="mt-4 text-sm text-slate-500">No users yet. Add people from the Users page.</p>}
      </section>
    </>
  );
}
