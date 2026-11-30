"use client";

import type { FormEvent } from "react";
import { ModalActions, ModalFrame } from "@/components/ui";
import type { UserInput, UserRow } from "@/types";

type Props = { mode: "create" | "update"; user?: UserRow; busy: boolean; onClose: () => void; onSave: (input: UserInput) => void };

export default function UserFormDialog({ mode, user, busy, onClose, onSave }: Props) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({ name: String(form.get("name") || "").trim(), email: String(form.get("email") || "").trim().toLowerCase() });
  }

  const close = busy ? () => undefined : onClose;
  const title = mode === "create" ? "Add a user" : "Edit user";

  return (
    <ModalFrame title={title} onClose={close} width="max-w-[480px]">
      <form key={`user-${mode}-${user?.id ?? "new"}`} onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Full name <span className="text-rose-500">*</span></span><input name="name" required maxLength={100} defaultValue={user?.name || ""} autoComplete="name" placeholder="e.g. Taylor Morgan" className="form-control" /></label>
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Email address <span className="text-rose-500">*</span></span><input name="email" required type="email" maxLength={150} defaultValue={user?.email || ""} autoComplete="email" placeholder="taylor@company.com" className="form-control" /></label>
        <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-500">This saves a row in <code className="rounded bg-slate-200/70 px-1">public.users</code>. Sign-in accounts and passwords are managed separately by Supabase Auth.</div>
        <ModalActions busy={busy} onClose={close} submitLabel={mode === "create" ? "Add user" : "Save changes"} />
      </form>
    </ModalFrame>
  );
}
