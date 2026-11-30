"use client";

import TaskFormDialog from "@/components/tasks/task-form-dialog";
import type { TaskInput, TaskRow, UserRow } from "@/types";

type Props = { task: TaskRow; users: UserRow[]; busy: boolean; onClose: () => void; onUpdate: (input: TaskInput) => void; onAddUser: () => void };

export default function UpdateTaskDialog({ task, users, busy, onClose, onUpdate, onAddUser }: Props) {
  return <TaskFormDialog mode="update" task={task} users={users} busy={busy} onClose={onClose} onSave={onUpdate} onAddUser={onAddUser} />;
}
