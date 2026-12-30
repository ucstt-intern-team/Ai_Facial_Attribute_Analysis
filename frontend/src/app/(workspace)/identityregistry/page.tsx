"use client";

import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Filter,
  Hash,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar, EmptyState, IconButton, PrimaryButton, SearchBox } from "@/components/ui";
import { Pagination } from "@/components/ui/pagination";
import type { AppRole, UserRow } from "@/types";
import { useWorkspacePage } from "../_components/workspace-page-context";

const USERS_PER_PAGE = 5;

export default function IdentityRegistryPage() {
  const {
    users,
    loading,
    role,
    viewerId,
    lastUpdatedStudent,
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
  const [majorFilter, setMajorFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState<"all" | AppRole>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [editContext, setEditContext] = useState<{
    id: number; index: number; scrollX: number; scrollY: number; revision: number; wasPinned: boolean; focusTarget: "edit" | "role";
  } | null>(null);
  const restoredRevision = useRef(0);
  const [restoredFor, setRestoredFor] = useState<string | null>(null);

  useEffect(() => {
    if (!viewerId) return;
    let saved: { search?: string; major?: string; year?: string; role?: string; page?: number; filtersOpen?: boolean } = {};
    try {
      saved = JSON.parse(sessionStorage.getItem(`ssrs:registry:${viewerId}`) || "{}") ?? {};
    } catch { /* Storage may be unavailable or contain an older value. */ }
    setSearch(typeof saved.search === "string" ? saved.search : "");
    setMajorFilter(typeof saved.major === "string" ? saved.major : "all");
    setYearFilter(typeof saved.year === "string" ? saved.year : "all");
    setRoleFilter(saved.role === "student" || saved.role === "student_affairs" ? saved.role : "all");
    setPage(typeof saved.page === "number" && Number.isInteger(saved.page) && saved.page > 0 ? saved.page : 1);
    setFiltersOpen(saved.filtersOpen === true);
    setEditContext(null);
    setRestoredFor(viewerId);
  }, [viewerId]);

  useEffect(() => {
    if (!viewerId || restoredFor !== viewerId) return;
    try {
      sessionStorage.setItem(`ssrs:registry:${viewerId}`, JSON.stringify({
        search, major: majorFilter, year: yearFilter, role: roleFilter, page, filtersOpen,
      }));
    } catch { /* The registry still works when browser storage is unavailable. */ }
  }, [viewerId, restoredFor, search, majorFilter, yearFilter, roleFilter, page, filtersOpen]);
  const majorOptions = useMemo(
    () => [...new Set([...users.map((user) => user.major?.trim()), majorFilter === "all" ? undefined : majorFilter].filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b)),
    [users, majorFilter],
  );
  const yearOptions = useMemo(
    () => [...new Set([...users.map((user) => user.academic_year?.trim()), yearFilter === "all" ? undefined : yearFilter].filter((value): value is string => Boolean(value)))].sort((a, b) => b.localeCompare(a)),
    [users, yearFilter],
  );
  const matchingUsers = useMemo(() => {
    const normalize = (value: string) =>
      value
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\s+/g, "");
    const term = normalize(search);

    return users.filter((user) => {
      const matchesSearch = !term || normalize(`${user.name}${user.email}${user.major ?? ""}${user.academic_year ?? ""}${user.roll_no ?? ""}${user.gender ?? ""}`).includes(term);
      return matchesSearch
        && (majorFilter === "all" || user.major === majorFilter)
        && (yearFilter === "all" || user.academic_year === yearFilter)
        && (roleFilter === "all" || user.role === roleFilter);
    });
  }, [users, search, majorFilter, yearFilter, roleFilter]);
  const filteredUsers = useMemo(() => {
    if (!editContext || lastUpdatedStudent?.id !== editContext.id
      || (lastUpdatedStudent.revision <= editContext.revision && !editContext.wasPinned)
      || matchingUsers.some((user) => user.id === editContext.id)) return matchingUsers;
    const updated = users.find((user) => user.id === editContext.id);
    if (!updated) return matchingUsers;
    const result = [...matchingUsers];
    result.splice(Math.min(editContext.index, result.length), 0, updated);
    return result;
  }, [matchingUsers, users, editContext, lastUpdatedStudent]);
  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const pageUsers = filteredUsers.slice(
    (currentPage - 1) * USERS_PER_PAGE,
    currentPage * USERS_PER_PAGE,
  );

  useEffect(() => {
    if (restoredFor === viewerId && !loading && users.length > 0 && page > pageCount) setPage(pageCount);
  }, [page, pageCount, loading, users.length, restoredFor, viewerId]);

  useLayoutEffect(() => {
    if (!editContext || !lastUpdatedStudent || lastUpdatedStudent.id !== editContext.id
      || lastUpdatedStudent.revision <= editContext.revision
      || restoredRevision.current === lastUpdatedStudent.revision) return;
    restoredRevision.current = lastUpdatedStudent.revision;
    const rows = document.querySelectorAll<HTMLElement>(`[data-student-row="${editContext.id}"]`);
    const visibleRow = Array.from(rows).find((row) => row.getClientRects().length > 0);
    const target = editContext.focusTarget === "role"
      ? 'button[aria-haspopup="menu"]' : 'button[title^="Edit "]';
    visibleRow?.querySelector<HTMLButtonElement>(target)?.focus({ preventScroll: true });
    window.scrollTo(editContext.scrollX, editContext.scrollY);
    if (visibleRow) {
      const rect = visibleRow.getBoundingClientRect();
      if (rect.top < 76 || rect.bottom > window.innerHeight) visibleRow.scrollIntoView({ block: "nearest" });
    }
  }, [editContext, lastUpdatedStudent]);

  function rememberStudentRow(user: UserRow, focusTarget: "edit" | "role") {
    setEditContext({
      focusTarget,
      id: user.id,
      index: filteredUsers.findIndex((row) => row.id === user.id),
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      revision: lastUpdatedStudent?.revision ?? 0,
      wasPinned: !matchingUsers.some((row) => row.id === user.id),
    });
  }

  function openStudentEditor(user: UserRow) {
    rememberStudentRow(user, "edit");
    onUpdate(user);
  }

  function changeStudentRole(user: UserRow, nextRole: AppRole) {
    rememberStudentRow(user, "role");
    onSetRole(user, nextRole);
  }

  function changePage(nextPage: number) {
    setEditContext(null);
    setPage(nextPage);
  }

  if (role !== "student_affairs") {
    return (
      <EmptyState
        title="Student affairs access required"
        detail="Only student affairs staff can manage student records."
      />
    );
  }

  return (
    <section className="student-registry min-w-0 rounded-2xl border border-slate-200/90 bg-white shadow-sm shadow-slate-200/20 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/20">
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-white px-4 py-4 dark:border-slate-700 dark:bg-slate-900 sm:px-6 sm:py-5">
        <div className="registry-toolbar flex flex-col gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Student records</h2>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-300">Showing {filteredUsers.length} of {users.length} {users.length === 1 ? "student" : "students"}</p>
          </div>
          <div className="registry-controls grid w-full min-w-0 gap-2">
            <PrimaryButton onClick={onCreate}><UserPlus size={16} /> Invite student</PrimaryButton>
            <SearchBox className="w-full" value={search} onChange={(value) => { setEditContext(null); setSearch(value); setPage(1); }} placeholder="Search students" />
            <button type="button" onClick={() => setFiltersOpen((current) => !current)} aria-expanded={filtersOpen} aria-controls="student-registry-filters" className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 dark:focus-visible:ring-blue-950 ${filtersOpen || majorFilter !== "all" || yearFilter !== "all" || roleFilter !== "all" ? "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-200" : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"}`}>
              <Filter size={16} /> Filters
              {(majorFilter !== "all" || yearFilter !== "all" || roleFilter !== "all") && <span className="flex size-5 items-center justify-center rounded-full bg-blue-700 text-[10px] text-white">{Number(majorFilter !== "all") + Number(yearFilter !== "all") + Number(roleFilter !== "all")}</span>}
            </button>
          </div>
        </div>
        {filtersOpen && <div id="student-registry-filters" className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3 dark:border-slate-700 dark:bg-slate-800/60">
          <FilterSelect icon={BookOpen} label="Major" allLabel="All majors" value={majorFilter} onChange={(value) => { setEditContext(null); setMajorFilter(value); setPage(1); }} options={majorOptions} />
          <FilterSelect icon={CalendarDays} label="Academic year" allLabel="All years" value={yearFilter} onChange={(value) => { setEditContext(null); setYearFilter(value); setPage(1); }} options={yearOptions} />
          <FilterSelect icon={ShieldCheck} label="Access role" allLabel="All roles" value={roleFilter} onChange={(value) => { setEditContext(null); setRoleFilter(value as "all" | AppRole); setPage(1); }} options={[{ value: "student", label: "Student" }, { value: "student_affairs", label: "Student Affairs" }]} />
          {(majorFilter !== "all" || yearFilter !== "all" || roleFilter !== "all" || search) && <div className="sm:col-span-3"><button type="button" onClick={() => { setEditContext(null); setMajorFilter("all"); setYearFilter("all"); setRoleFilter("all"); setSearch(""); setPage(1); }} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-300 dark:hover:bg-blue-950"><X size={14} /> Clear all filters</button></div>}
        </div>}
      </div>
      {pageUsers.length ? <>
        <div className="registry-wide-table">
          <table className="w-full table-fixed text-left">
            <caption className="sr-only">Student registry records</caption>
            <colgroup><col className="w-[16%]" /><col className="w-[18%]" /><col className="w-[8%]" /><col className="w-[12%]" /><col className="w-[13%]" /><col className="w-[8%]" /><col className="w-[16%]" /><col className="w-[9%]" /></colgroup>
            <thead className="bg-slate-100 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600 dark:bg-slate-800 dark:text-slate-200"><tr>
              <ColumnHeading icon={UserRound} label="Student" className="pl-5" />
              <ColumnHeading icon={Mail} label="Email" />
              <ColumnHeading icon={BookOpen} label="Major" />
              <ColumnHeading icon={CalendarDays} label="Academic year" />
              <ColumnHeading icon={Hash} label="Roll number" />
              <ColumnHeading icon={UsersRound} label="Gender" />
              <ColumnHeading icon={ShieldCheck} label="Access role" />
              <ColumnHeading icon={Pencil} label="Actions" className="pr-4 text-right" />
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{pageUsers.map((user) => <UserRow key={user.id} selected={Boolean(editContext && lastUpdatedStudent?.id === user.id && lastUpdatedStudent.revision > editContext.revision)} user={user} onUpdate={() => openStudentEditor(user)} onDelete={() => onDelete(user)} onSetRole={(nextRole) => changeStudentRole(user, nextRole)} />)}</tbody>
          </table>
        </div>
        <div className="registry-compact-table">
          <table className="w-full table-fixed text-left">
            <caption className="sr-only">Student registry records</caption>
            <colgroup><col className="w-[22%]" /><col className="w-[26%]" /><col className="w-[32%]" /><col className="w-[20%]" /></colgroup>
            <thead className="bg-slate-100 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600 dark:bg-slate-800 dark:text-slate-200"><tr>
              <ColumnHeading icon={UserRound} label="Student" className="pl-5" />
              <ColumnHeading icon={Mail} label="Email" />
              <ColumnHeading icon={BookOpen} label="Academic details" />
              <ColumnHeading icon={ShieldCheck} label="Access & actions" />
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{pageUsers.map((user) => <CompactUserRow key={user.id} selected={Boolean(editContext && lastUpdatedStudent?.id === user.id && lastUpdatedStudent.revision > editContext.revision)} user={user} onUpdate={() => openStudentEditor(user)} onDelete={() => onDelete(user)} onSetRole={(nextRole) => changeStudentRole(user, nextRole)} />)}</tbody>
          </table>
        </div>
        <div className="registry-small-table">
          <table className="w-full table-fixed text-left">
            <caption className="sr-only">Student registry records</caption>
            <colgroup><col className="w-[56%]" /><col className="w-[44%]" /></colgroup>
            <thead className="bg-slate-100 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600 dark:bg-slate-800 dark:text-slate-200"><tr>
              <ColumnHeading icon={UserRound} label="Student & access" className="pl-3 sm:pl-5" />
              <ColumnHeading icon={BookOpen} label="Academic details" className="px-2 sm:px-4" />
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">{pageUsers.map((user) => <MobileUserRow key={user.id} selected={Boolean(editContext && lastUpdatedStudent?.id === user.id && lastUpdatedStudent.revision > editContext.revision)} user={user} onUpdate={() => openStudentEditor(user)} onDelete={() => onDelete(user)} onSetRole={(nextRole) => changeStudentRole(user, nextRole)} />)}</tbody>
          </table>
        </div>
      </> : <EmptyState title={users.length ? "No matching students" : "No students are registered"} detail={users.length ? "Try changing the search or filters." : "Use Invite student to add a student to the university directory."} />}
      <Pagination page={currentPage} pageSize={USERS_PER_PAGE} totalItems={filteredUsers.length} itemLabel={filteredUsers.length === 1 ? "student" : "students"} onPageChange={changePage} loading={loading} />
    </section>
  );
}

function ColumnHeading({ icon: Icon, label, className = "" }: { icon: LucideIcon; label: string; className?: string }) {
  return <th scope="col" className={`px-2 py-3.5 sm:px-3 ${className}`}><span className="inline-flex max-w-full items-center gap-1.5 leading-tight"><Icon size={13} aria-hidden="true" className="shrink-0 text-blue-600 dark:text-blue-300" /><span className="min-w-0 whitespace-normal">{label}</span></span></th>;
}

function CellValue({ icon: Icon, children, mono = false }: { icon: LucideIcon; children: string; mono?: boolean }) {
  return <span className={`inline-flex max-w-full items-start gap-1.5 text-[11px] leading-4 text-slate-700 dark:text-slate-200 ${mono ? "font-mono" : ""}`}><Icon size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500" /><span className="min-w-0 break-words">{children}</span></span>;
}

function UserRow({ user, selected, onUpdate, onDelete, onSetRole }: { selected: boolean; user: UserRow; onUpdate: () => void; onDelete: () => void; onSetRole: (role: AppRole) => void }) {
  const isPendingInvite = user.invite_status === "pending";
  const roleLabel = user.role === "student_affairs" ? "Student Affairs" : "Student";
  const genderLabel = user.gender ? `${user.gender[0].toUpperCase()}${user.gender.slice(1)}` : "—";
  return <tr data-student-row={user.id} data-student-selected={selected || undefined} className="group transition-colors hover:bg-blue-50/50 dark:hover:bg-slate-800/70">
    <td className="px-4 py-4 pl-5"><div className="flex min-w-0 items-center gap-2"><Avatar user={user} size="small" /><div className="min-w-0"><p className="break-words text-xs font-semibold text-slate-900 dark:text-slate-100">{user.name}</p><p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">{roleLabel}</p></div></div></td>
    <td className="px-3 py-4"><span className="inline-flex max-w-full items-start gap-1.5 break-all text-[11px] text-slate-700 dark:text-slate-200"><Mail size={13} className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500" />{user.email}</span>{isPendingInvite && <span className="mt-1.5 inline-flex rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">Invitation pending</span>}</td>
    <td className="px-4 py-4"><CellValue icon={BookOpen}>{user.major || "—"}</CellValue></td>
    <td className="px-4 py-4"><CellValue icon={CalendarDays}>{user.academic_year || "—"}</CellValue></td>
    <td className="px-4 py-4"><CellValue icon={Hash} mono>{user.roll_no || "—"}</CellValue></td>
    <td className="px-4 py-4"><CellValue icon={UsersRound}>{genderLabel}</CellValue></td>
    <td className="px-2 py-4">{user.auth_user_id ? <RoleDropdown name={user.name} value={user.role} onChange={onSetRole} /> : <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 py-1.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"><UserRound size={13} /> No login yet</span>}</td>
    <td className="px-2 py-4"><div className="flex justify-end gap-0.5 opacity-80 transition group-hover:opacity-100"><IconButton label={`Edit ${user.name}'s student record`} onClick={onUpdate}><Pencil size={15} /></IconButton><IconButton label={`Remove ${user.name} from the registry`} onClick={onDelete} danger><Trash2 size={15} /></IconButton></div></td>
  </tr>;
}

function CompactUserRow({ user, selected, onUpdate, onDelete, onSetRole }: { selected: boolean; user: UserRow; onUpdate: () => void; onDelete: () => void; onSetRole: (role: AppRole) => void }) {
  const isPendingInvite = user.invite_status === "pending";
  return <tr data-student-row={user.id} data-student-selected={selected || undefined} className="group align-top transition-colors hover:bg-blue-50/50 dark:hover:bg-slate-800/70">
    <td className="px-3 py-3 sm:px-4 sm:py-4"><div className="flex min-w-0 items-start gap-2.5"><Avatar user={user} size="small" /><div className="min-w-0"><p className="break-words text-xs font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>{isPendingInvite && <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">Invite pending</span>}</div></div></td>
    <td className="px-2 py-3 sm:px-3 sm:py-4"><span className="inline-flex max-w-full items-start gap-1.5 break-all text-[11px] leading-4 text-slate-700 dark:text-slate-200"><Mail size={13} className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500" />{user.email}</span></td>
    <td className="px-2 py-3 sm:px-3 sm:py-4"><AcademicDetails user={user} /></td>
    <td className="px-2 py-3 sm:px-3 sm:py-4"><div className="flex min-w-0 flex-col items-start gap-2">{user.auth_user_id ? <RoleDropdown name={user.name} value={user.role} onChange={onSetRole} /> : <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"><UserRound size={12} /> No login</span>}<UserActions user={user} onUpdate={onUpdate} onDelete={onDelete} /></div></td>
  </tr>;
}

function MobileUserRow({ user, selected, onUpdate, onDelete, onSetRole }: { selected: boolean; user: UserRow; onUpdate: () => void; onDelete: () => void; onSetRole: (role: AppRole) => void }) {
  const isPendingInvite = user.invite_status === "pending";
  return <tr data-student-row={user.id} data-student-selected={selected || undefined} className="group align-top transition-colors hover:bg-blue-50/50 dark:hover:bg-slate-800/70">
    <td className="px-2.5 py-3 sm:px-4 sm:py-4"><div className="flex min-w-0 items-start gap-2"><Avatar user={user} size="small" /><div className="min-w-0 flex-1"><p className="break-words text-xs font-semibold text-slate-900 dark:text-slate-100">{user.name}</p><p className="mt-1 break-all text-[10px] leading-4 text-slate-600 dark:text-slate-300">{user.email}</p>{isPendingInvite && <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">Invite pending</span>}</div></div><div className="mt-2 flex min-w-0 flex-wrap items-center gap-1">{user.auth_user_id ? <RoleDropdown name={user.name} value={user.role} onChange={onSetRole} /> : <span className="inline-flex min-h-8 items-center gap-1 rounded-full bg-slate-100 px-2 text-[9px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"><UserRound size={11} /> No login</span>}<UserActions user={user} onUpdate={onUpdate} onDelete={onDelete} /></div></td>
    <td className="px-2 py-3 sm:px-3 sm:py-4"><AcademicDetails user={user} /></td>
  </tr>;
}

function AcademicDetails({ user }: { user: UserRow }) {
  return <dl className="registry-academic-details grid min-w-0 gap-x-3 gap-y-2.5">
    <StudentDetail icon={BookOpen} label="Major" value={user.major || "—"} />
    <StudentDetail icon={CalendarDays} label="Academic year" value={user.academic_year || "—"} />
    <StudentDetail icon={Hash} label="Roll number" value={user.roll_no || "—"} />
    <StudentDetail icon={UsersRound} label="Gender" value={user.gender ? `${user.gender[0].toUpperCase()}${user.gender.slice(1)}` : "—"} />
  </dl>;
}

function UserActions({ user, onUpdate, onDelete }: { user: UserRow; onUpdate: () => void; onDelete: () => void }) {
  return <div className="flex shrink-0 gap-0.5"><IconButton label={`Edit ${user.name}'s student record`} onClick={onUpdate}><Pencil size={14} /></IconButton><IconButton label={`Remove ${user.name} from the registry`} onClick={onDelete} danger><Trash2 size={14} /></IconButton></div>;
}

function StudentDetail({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return <div className="min-w-0"><dt className="flex items-start gap-1 text-[10px] font-semibold leading-4 text-slate-500 dark:text-slate-400"><Icon size={12} className="mt-0.5 shrink-0" />{label}</dt><dd className="mt-0.5 break-words pl-4 text-xs font-medium leading-4 text-slate-800 dark:text-slate-100">{value}</dd></div>;
}

function FilterSelect({ icon: Icon, label, allLabel, value, onChange, options }: { icon: LucideIcon; label: string; allLabel: string; value: string; onChange: (value: string) => void; options: readonly (string | { value: string; label: string })[] }) {
  const normalized = options.map((option) => typeof option === "string" ? { value: option, label: option } : option);
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
        <Icon size={13} className="text-blue-600 dark:text-blue-300" />{label}
      </span>
      <span className="relative flex h-11 items-center rounded-xl border border-slate-200 bg-white transition focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 dark:border-slate-600 dark:bg-slate-900 dark:focus-within:border-blue-500 dark:focus-within:ring-blue-950">
        <select
          value={value}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
          aria-label={`Filter by ${label.toLowerCase()}`}
          className="h-full min-w-0 w-full appearance-none rounded-xl bg-transparent pl-3 pr-9 text-sm text-slate-800 outline-none dark:text-slate-100"
        >
          <option value="all">{allLabel}</option>
          {normalized.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-3 text-slate-400" />
      </span>
    </label>
  );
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
      <button ref={triggerRef} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Change ${name}'s access role`} onClick={() => setOpen((current) => !current)} className={`inline-flex h-auto min-h-10 w-full max-w-[140px] min-w-0 items-center gap-1.5 rounded-xl border px-2 text-[11px] font-semibold leading-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${open ? "border-blue-400 bg-blue-50 text-blue-900 shadow-sm dark:border-blue-600 dark:bg-blue-950/60 dark:text-blue-100" : "border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-700 dark:hover:bg-slate-800"}`}>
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
