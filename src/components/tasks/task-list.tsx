"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar, EmptyState, IconButton, PrimaryButton, SearchBox, StatusBadge } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, getUserById } from "@/lib/utils";
import type { TaskFilter, TaskRow, UserRow } from "@/types";

type Props = {
  tasks: TaskRow[];
  users: UserRow[];
  loading: boolean;
  onCreate: () => void;
  onUpdate: (task: TaskRow) => void;
  onDelete: (task: TaskRow) => void;
};

const filters: { value: TaskFilter; label: string }[] = [
  { value: "all", label: "All reviews" },
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

export default function TaskList({ tasks, users, loading, onCreate, onUpdate, onDelete }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<TaskFilter>("all");
  const userById = getUserById(users);
  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const status = task.status || "pending";
    const owner = userById.get(task.user_id);
    const term = search.trim().toLowerCase();
    const matchesFilter = filter === "all" || status === filter;
    const matchesSearch = !term || [task.title, task.description || "", owner?.name || "", owner?.email || ""].some((value) => value.toLowerCase().includes(term));
    return matchesFilter && matchesSearch;
  }), [tasks, filter, search, userById]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">{filters.map((option) => <button key={option.value} type="button" onClick={() => setFilter(option.value)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${filter === option.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>{option.label}{option.value === "all" ? <span className="ml-1.5 text-slate-400">{tasks.length}</span> : null}</button>)}</div>
        <SearchBox value={search} onChange={setSearch} placeholder="Search reviews or identities" />
      </div>
      {visibleTasks.length ? <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left"><thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-6 py-3.5">Review item</th><th className="px-4 py-3.5">Identity</th><th className="px-4 py-3.5">Status</th><th className="px-4 py-3.5">Created</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleTasks.map((task) => <TaskRow key={task.id} task={task} owner={userById.get(task.user_id)} onUpdate={() => onUpdate(task)} onDelete={() => onDelete(task)} />)}</tbody></table></div> : <EmptyState title={tasks.length ? "No matching review items" : "No review items yet"} detail={tasks.length ? "Try another search or status filter." : "Create an item to track an identity check or follow-up."} action={!tasks.length && <PrimaryButton onClick={onCreate}><Plus size={15} /> New review item</PrimaryButton>} />}
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-400 sm:px-6"><span>Showing {visibleTasks.length} of {tasks.length} review items</span>{loading && <span role="status" aria-label="Refreshing review queue"><span className="sr-only">Refreshing review queue</span><Skeleton className="h-3 w-16" /></span>}</div>
    </section>
  );
}

function TaskRow({ task, owner, onUpdate, onDelete }: { task: TaskRow; owner?: UserRow; onUpdate: () => void; onDelete: () => void }) {
  return <tr className="group transition hover:bg-slate-50/70"><td className="max-w-[390px] px-6 py-4"><p className="truncate text-sm font-semibold text-slate-800">{task.title}</p>{task.description && <p className="mt-1 max-w-[360px] truncate text-xs text-slate-400">{task.description}</p>}</td><td className="px-4 py-4"><div className="flex items-center gap-2.5">{owner ? <Avatar user={owner} size="small" /> : <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-[10px] text-slate-400">—</span>}<span className="text-xs font-medium text-slate-600">{owner?.name || "Unknown user"}</span></div></td><td className="px-4 py-4"><StatusBadge status={task.status} /></td><td className="px-4 py-4 text-xs text-slate-500">{formatDate(task.created_at)}</td><td className="px-5 py-4"><div className="flex justify-end gap-1 opacity-70 transition group-hover:opacity-100"><IconButton label="Edit task" onClick={onUpdate}><Pencil size={15} /></IconButton><IconButton label="Delete task" onClick={onDelete} danger><Trash2 size={15} /></IconButton></div></td></tr>;
}
