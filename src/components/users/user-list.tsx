"use client";

import { Mail, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar, EmptyState, IconButton, PrimaryButton, SearchBox } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { countUserTasks, formatDate } from "@/lib/utils";
import type { AppRole, TaskRow, UserRow } from "@/types";

type Props = {
  users: UserRow[];
  tasks: TaskRow[];
  loading: boolean;
  onCreate: () => void;
  onUpdate: (user: UserRow) => void;
  onDelete: (user: UserRow) => void;
  onSetRole: (user: UserRow, role: AppRole) => void;
};

export default function UserList({ users, tasks, loading, onCreate, onUpdate, onDelete, onSetRole }: Props) {
  const [search, setSearch] = useState("");
  const visibleUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => !term || `${user.name} ${user.email}`.toLowerCase().includes(term));
  }, [users, search]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20">
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><p className="text-xs text-slate-400">{users.length} {users.length === 1 ? "identity" : "identities"} in your directory</p></div><SearchBox value={search} onChange={setSearch} placeholder="Search name or email" /></div>
      {visibleUsers.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-6 py-3.5">Identity</th><th className="px-4 py-3.5">Email address</th><th className="px-4 py-3.5">Role</th><th className="px-4 py-3.5">Added</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleUsers.map((user) => <UserRow key={user.id} user={user} taskCount={countUserTasks(tasks, user.id)} onUpdate={() => onUpdate(user)} onDelete={() => onDelete(user)} onSetRole={(role) => onSetRole(user, role)} />)}</tbody></table></div> : <EmptyState title={users.length ? "No matching identities" : "Your directory is empty"} detail={users.length ? "Try a different name or email." : "Add an identity to include them in your workspace and review queue."} action={!users.length && <PrimaryButton onClick={onCreate}><Plus size={15} /> Add identity</PrimaryButton>} />}
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-400 sm:px-6"><span>Showing {visibleUsers.length} of {users.length} identities</span>{loading && <span role="status" aria-label="Refreshing identity registry"><span className="sr-only">Refreshing identity registry</span><Skeleton className="h-3 w-16" /></span>}</div>
    </section>
  );
}

function UserRow({ user, taskCount, onUpdate, onDelete, onSetRole }: { user: UserRow; taskCount: number; onUpdate: () => void; onDelete: () => void; onSetRole: (role: AppRole) => void }) {
  return <tr className="group transition hover:bg-slate-50/70"><td className="px-6 py-4"><div className="flex items-center gap-3"><Avatar user={user} /><div><p className="text-sm font-semibold text-slate-800">{user.name}</p><p className="mt-1 text-[11px] text-slate-400">{taskCount} {taskCount === 1 ? "task" : "tasks"}</p></div></div></td><td className="px-4 py-4"><span className="inline-flex items-center gap-2 text-xs text-slate-600"><Mail size={14} className="text-slate-400" />{user.email}</span></td><td className="px-4 py-4">{user.auth_user_id ? <select aria-label={`Role for ${user.name}`} value={user.role} onChange={(event) => onSetRole(event.target.value as AppRole)} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold capitalize text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"><option value="user">User</option><option value="admin">Admin</option></select> : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">Directory only</span>}</td><td className="px-4 py-4 text-xs text-slate-500">{formatDate(user.created_at)}</td><td className="px-5 py-4"><div className="flex justify-end gap-1 opacity-70 transition group-hover:opacity-100"><IconButton label="Edit user" onClick={onUpdate}><Pencil size={15} /></IconButton><IconButton label="Delete user" onClick={onDelete} danger><Trash2 size={15} /></IconButton></div></td></tr>;
}
