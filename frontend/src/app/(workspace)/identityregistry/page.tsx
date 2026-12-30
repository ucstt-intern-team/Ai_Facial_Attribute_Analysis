"use client";

import { Check, ChevronDown, Mail, Pencil, Plus, ShieldCheck, Trash2, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar, EmptyState, IconButton, PrimaryButton, SearchBox } from "@/components/ui";
import { Pagination } from "@/components/ui/pagination";
import { formatDate } from "@/lib/utils";
import type { AppRole, UserRow } from "@/types";
import { useWorkspacePage } from "../_components/workspace-page-context";

const USERS_PER_PAGE = 5;

export default function IdentityRegistryPage() {
  const {
    users,
    loading,
    role,
    onCreateUser,
    onUpdateUser,
    onDeleteUser,
    onSetUserRole,
  } = useWorkspacePage();
  const onCreate = onCreateUser;
  const onUpdate = onUpdateUser;
  const onDelete = onDeleteUser;
  const onSetRole = onSetUserRole;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const filteredUsers = useMemo(() => {
    const normalize = (value: string) =>
      value
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\s+/g, "");
    const term = normalize(search);

    return users.filter(
      (user) => !term || normalize(`${user.name}${user.email}${user.major ?? ""}${user.academic_year ?? ""}${user.roll_no ?? ""}${user.gender ?? ""}`).includes(term),
    );
  }, [users, search]);
  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const pageUsers = filteredUsers.slice(
    (currentPage - 1) * USERS_PER_PAGE,
    currentPage * USERS_PER_PAGE,
  );

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  if (role !== "student_affairs") {
    return (
      <EmptyState
        title="Student affairs access required"
        detail="Only student affairs staff can manage student records."
      />
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm shadow-slate-200/20 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/20">
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Student records</h2>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-300">{users.length} {users.length === 1 ? "student" : "students"} in the university directory</p>
          </div>
          <PrimaryButton onClick={onCreate}><Plus size={15} /> Invite student</PrimaryButton>
        </div>
        <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search name, email, major, or roll number" />
      </div>
      {pageUsers.length ? <div className="overflow-x-auto"><table className="w-full min-w-[1120px] text-left"><thead className="bg-slate-100 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600 dark:bg-slate-800 dark:text-slate-200"><tr><th className="px-6 py-3.5">Student</th><th className="px-4 py-3.5">Email</th><th className="px-4 py-3.5">Major</th><th className="px-4 py-3.5">Academic year</th><th className="px-4 py-3.5">Roll number</th><th className="px-4 py-3.5">Gender</th><th className="px-4 py-3.5">Access role</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-700">{pageUsers.map((user) => <UserRow key={user.id} user={user} onUpdate={() => onUpdate(user)} onDelete={() => onDelete(user)} onSetRole={(role) => onSetRole(user, role)} />)}</tbody></table></div> : <EmptyState title={users.length ? "No matching students" : "No students are registered"} detail={users.length ? "Try a different name, email, major, or roll number." : "Use Invite student to add a student to the university directory."} />}
      <Pagination page={currentPage} pageSize={USERS_PER_PAGE} totalItems={filteredUsers.length} itemLabel={filteredUsers.length === 1 ? "student" : "students"} onPageChange={setPage} loading={loading} />
    </section>
  );
}

function UserRow({ user, onUpdate, onDelete, onSetRole }: { user: UserRow; onUpdate: () => void; onDelete: () => void; onSetRole: (role: AppRole) => void }) {
  const isPendingInvite = user.invite_status === "pending";
  const roleLabel = user.role === "student_affairs" ? "Student Affairs" : "Student";
  return <tr className="group transition hover:bg-slate-50/80 dark:hover:bg-slate-800/75"><td className="px-6 py-4"><div className="flex items-center gap-3"><Avatar user={user} /><div><p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{user.name}</p><p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{roleLabel}</p></div></div></td><td className="px-4 py-4"><span className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200"><Mail size={14} className="text-slate-400 dark:text-slate-500" />{user.email}</span>{isPendingInvite && <span className="mt-1.5 inline-flex rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">Invitation pending</span>}</td><td className="px-4 py-4 text-xs text-slate-700 dark:text-slate-200">{user.major ?? "—"}</td><td className="px-4 py-4 text-xs text-slate-700 dark:text-slate-200">{user.academic_year ?? "—"}</td><td className="px-4 py-4 font-mono text-xs text-slate-700 dark:text-slate-200">{user.roll_no ?? "—"}</td><td className="px-4 py-4 text-xs capitalize text-slate-700 dark:text-slate-200">{user.gender ?? "—"}</td><td className="px-4 py-4">{user.auth_user_id ? <RoleDropdown name={user.name} value={user.role} onChange={onSetRole} /> : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">No login yet</span>}</td><td className="px-5 py-4"><div className="flex justify-end gap-1 opacity-80 transition group-hover:opacity-100"><IconButton label="Edit student record" onClick={onUpdate}><Pencil size={15} /></IconButton><IconButton label="Remove student" onClick={onDelete} danger><Trash2 size={15} /></IconButton></div></td></tr>;
}

function RoleDropdown({ name, value, onChange }: { name: string; value: AppRole; onChange: (role: AppRole) => void }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const CurrentIcon = value === "student_affairs" ? ShieldCheck : UserRound;

  useEffect(() => {
    if (!open) return;
    function updatePosition() {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const menuHeight = 184;
      const top = rect.bottom + 8 + menuHeight > window.innerHeight ? Math.max(8, rect.top - menuHeight - 8) : rect.bottom + 8;
      const left = Math.min(rect.left, window.innerWidth - 248);
      setPosition({ top, left: Math.max(8, left) });
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    updatePosition();
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  const options: { role: AppRole; label: string; detail: string; icon: LucideIcon }[] = [
    { role: "student", label: "Student", detail: "Student workspace access", icon: UserRound },
    { role: "student_affairs", label: "Student Affairs", detail: "Manage student records and access", icon: ShieldCheck },
  ];

  return (
    <>
      <button ref={triggerRef} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Change ${name}'s access role`} onClick={() => setOpen((current) => !current)} className={`inline-flex h-10 min-w-[118px] items-center gap-2 rounded-xl border px-2.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${open ? "border-blue-400 bg-blue-50 text-blue-900 shadow-sm dark:border-blue-600 dark:bg-blue-950/60 dark:text-blue-100" : "border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-700 dark:hover:bg-slate-800"}`}>
        <span className={`flex size-7 items-center justify-center rounded-lg ${value === "student_affairs" ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}><CurrentIcon size={14} /></span>
        <span className="flex-1 text-left">{value === "student_affairs" ? "Student Affairs" : "Student"}</span>
        <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && position && createPortal(
        <div ref={menuRef} role="menu" aria-label={`Access role for ${name}`} style={{ position: "fixed", top: position.top, left: position.left, width: 240, zIndex: 100 }} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_48px_-16px_rgba(15,23,42,.38)] dark:border-slate-700 dark:bg-slate-900">
          <p className="px-3 pb-1 pt-2 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Choose access role</p>
          {options.map((option) => {
            const OptionIcon = option.icon;
            const selected = value === option.role;
            return <button key={option.role} type="button" role="menuitemradio" aria-checked={selected} onClick={() => { onChange(option.role); setOpen(false); }} className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${selected ? "bg-blue-50 text-blue-900 dark:bg-blue-950/70 dark:text-blue-100" : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"}`}>
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${option.role === "student_affairs" ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-200"}`}><OptionIcon size={15} /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{option.label}</span><span className="mt-0.5 block text-[10px] text-slate-500 dark:text-slate-400">{option.detail}</span></span>
              {selected && <Check size={15} className="shrink-0 text-blue-700 dark:text-blue-300" />}
            </button>;
          })}
        </div>,
        document.body,
      )}
    </>
  );
}
