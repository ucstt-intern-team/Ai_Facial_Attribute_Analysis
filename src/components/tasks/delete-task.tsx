"use client";

import { ConfirmDeleteDialog } from "@/components/ui";
import type { TaskRow } from "@/types";

type Props = { task: TaskRow; busy: boolean; onClose: () => void; onConfirm: () => void };

export default function DeleteTaskDialog({ task, busy, onClose, onConfirm }: Props) {
  return <ConfirmDeleteDialog title="Delete this task?" message={<>“{task.title}” will be permanently deleted. This action cannot be undone.</>} busy={busy} onClose={onClose} onConfirm={onConfirm} />;
}
