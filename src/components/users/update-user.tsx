"use client";

import UserFormDialog from "@/components/users/user-form-dialog";
import type { UserInput, UserRow } from "@/types";

type Props = { user: UserRow; busy: boolean; onClose: () => void; onUpdate: (input: UserInput) => void };

export default function UpdateUserDialog({ user, busy, onClose, onUpdate }: Props) {
  return <UserFormDialog mode="update" user={user} busy={busy} onClose={onClose} onSave={onUpdate} />;
}
