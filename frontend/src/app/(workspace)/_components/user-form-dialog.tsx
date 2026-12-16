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
  const title = mode === "create" ? "Invite a user" : "Edit user";

  return (
    <ModalFrame title={title} onClose={close} width="max-w-[480px]">
      <form key={`user-${mode}-${user?.id ?? "new"}`} onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Full name <span className="text-rose-500">*</span></span><input name="name" required maxLength={100} defaultValue={user?.name || ""} autoComplete="name" placeholder="e.g. Taylor Morgan" className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950" /></label>
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Email address <span className="text-rose-500">*</span></span><input name="email" required type="email" maxLength={150} defaultValue={user?.email || ""} autoComplete="email" placeholder="taylor@company.com" readOnly={mode === "update"} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 read-only:bg-slate-50 read-only:text-slate-500 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950 dark:read-only:bg-slate-800 dark:read-only:text-slate-400" />{mode === "update" && <span className="mt-1.5 block text-[11px] text-slate-500 dark:text-slate-400">Email changes are managed through the signed-in account.</span>}</label>
        {mode === "create" ? (
          <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">FaceBridge will email a secure invitation link to this address. The recipient will choose their own password after opening the link.</div>
        ) : (
          <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">This updates the user profile in FaceBridge. Sign-in credentials are managed securely by Supabase Auth.</div>
        )}
        <ModalActions busy={busy} onClose={close} submitLabel={mode === "create" ? "Send invitation" : "Save changes"} />
      </form>
    </ModalFrame>
  );
}
