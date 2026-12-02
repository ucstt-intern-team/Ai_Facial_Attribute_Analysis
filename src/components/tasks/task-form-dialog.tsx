"use client";

import type { FormEvent } from "react";
import { ModalActions, ModalFrame } from "@/components/ui";
import type { TaskInput, TaskRow, TaskStatus, UserRow } from "@/types";

const statuses: { value: TaskStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

type Props = {
  mode: "create" | "update";
  task?: TaskRow;
  users: UserRow[];
  busy: boolean;
  onClose: () => void;
  onSave: (input: TaskInput) => void;
  onAddUser: () => void;
};

export default function TaskFormDialog({ mode, task, users, busy, onClose, onSave, onAddUser }: Props) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      title: String(form.get("title") || "").trim(),
      description: String(form.get("description") || "").trim() || null,
      status: String(form.get("status") || "pending") as TaskStatus,
      user_id: Number(form.get("user_id")),
    });
  }

  const close = busy ? () => undefined : onClose;
  const title = mode === "create" ? "Create a task" : "Edit task";

  return (
    <ModalFrame title={title} onClose={close}>
      <form key={`task-${mode}-${task?.id ?? "new"}`} onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Task title <span className="text-rose-500">*</span></span><input name="title" required maxLength={200} defaultValue={task?.title || ""} placeholder="e.g. Prepare the weekly report" className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-50" /></label>
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Description <span className="font-normal text-slate-400">(optional)</span></span><textarea name="description" rows={3} defaultValue={task?.description || ""} placeholder="Add a few details about this task..." className="block min-h-[92px] w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-50" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Assigned to <span className="text-rose-500">*</span></span><select name="user_id" required defaultValue={task?.user_id ?? ""} disabled={!users.length} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-50"><option value="" disabled>{users.length ? "Choose a user" : "Add a user first"}</option>{users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label>
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Status</span><select name="status" defaultValue={task?.status || "pending"} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-50">{statuses.map((status) => <option value={status.value} key={status.value}>{status.label}</option>)}</select></label>
        </div>
        {!users.length && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">A task needs a user because of the `tasks.user_id` relationship. <button type="button" onClick={onAddUser} className="font-semibold underline underline-offset-2">Add a user first.</button></div>}
        <ModalActions busy={busy} onClose={close} submitLabel={mode === "create" ? "Create task" : "Save changes"} />
      </form>
    </ModalFrame>
  );
}
