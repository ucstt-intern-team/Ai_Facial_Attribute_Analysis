"use client";

import TaskFormDialog from "@/components/tasks/task-form-dialog";
import type { TaskInput, UserRow } from "@/types";

type Props = { users: UserRow[]; busy: boolean; onClose: () => void; onCreate: (input: TaskInput) => void; onAddUser: () => void };

export default function CreateTaskDialog({ users, busy, onClose, onCreate, onAddUser }: Props) {
  return <TaskFormDialog mode="create" users={users} busy={busy} onClose={onClose} onSave={onCreate} onAddUser={onAddUser} />;
}
