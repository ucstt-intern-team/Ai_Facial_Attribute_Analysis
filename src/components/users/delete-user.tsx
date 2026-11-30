"use client";

import { ConfirmDeleteDialog } from "@/components/ui";
import type { UserRow } from "@/types";

type Props = { user: UserRow; busy: boolean; onClose: () => void; onConfirm: () => void };

export default function DeleteUserDialog({ user, busy, onClose, onConfirm }: Props) {
  return <ConfirmDeleteDialog title="Delete this user?" message={<>The public.users row for “{user.name}” and all tasks assigned to them will be permanently deleted. Their Supabase Auth account will remain. This action cannot be undone.</>} busy={busy} onClose={onClose} onConfirm={onConfirm} />;
}
