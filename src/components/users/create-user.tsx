"use client";

import UserFormDialog from "@/components/users/user-form-dialog";
import type { UserInput } from "@/types";

type Props = { busy: boolean; onClose: () => void; onCreate: (input: UserInput) => void };

export default function CreateUserDialog({ busy, onClose, onCreate }: Props) {
  return <UserFormDialog mode="create" busy={busy} onClose={onClose} onSave={onCreate} />;
}
