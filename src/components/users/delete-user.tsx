"use client";

import { ConfirmDeleteDialog } from "@/components/ui";
import type { UserRow } from "@/types";

type Props = { user: UserRow; busy: boolean; onClose: () => void; onConfirm: () => void };

export default function DeleteUserDialog({ user, busy, onClose, onConfirm }: Props) {
  const message = user.auth_user_id
    ? <>The Supabase account for “{user.name}”, its face profile, and all assigned tasks will be permanently deleted. This action cannot be undone.</>
    : <>The directory row for “{user.name}” and all assigned tasks will be permanently deleted. This action cannot be undone.</>;
  return <ConfirmDeleteDialog title="Delete this user?" message={message} busy={busy} onClose={onClose} onConfirm={onConfirm} />;
}
