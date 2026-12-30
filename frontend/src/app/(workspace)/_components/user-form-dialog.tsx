"use client";

import type { FormEvent } from "react";
import { ModalActions, ModalFrame } from "@/components/ui";
import type { UserInput, UserRow } from "@/types";

type Props = { mode: "create" | "update"; user?: UserRow; busy: boolean; onClose: () => void; onSave: (input: UserInput) => void };

export default function UserFormDialog({ mode, user, busy, onClose, onSave }: Props) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      name: String(form.get("name") || "").trim(),
      email: String(form.get("email") || "").trim().toLowerCase(),
      major: String(form.get("major") || "") as UserInput["major"],
      academic_year: String(form.get("academic_year") || "").trim(),
      roll_no: String(form.get("roll_no") || "").trim().toUpperCase(),
      gender: String(form.get("gender") || "") as UserInput["gender"],
    });
  }

  const close = busy ? () => undefined : onClose;
  const title = mode === "create" ? "Invite a student" : "Edit student record";

  return (
    <ModalFrame title={title} onClose={close} width="max-w-[480px]">
      <form key={`user-${mode}-${user?.id ?? "new"}`} onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Full name <span className="text-rose-500">*</span></span><input name="name" required maxLength={100} defaultValue={user?.name || ""} autoComplete="name" placeholder="e.g. Taylor Morgan" className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950" /></label>
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Email address <span className="text-rose-500">*</span></span><input name="email" required type="email" maxLength={150} defaultValue={user?.email || ""} autoComplete="email" placeholder="taylor@company.com" readOnly={mode === "update"} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 read-only:bg-slate-50 read-only:text-slate-500 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950 dark:read-only:bg-slate-800 dark:read-only:text-slate-400" />{mode === "update" && <span className="mt-1.5 block text-[11px] text-slate-500 dark:text-slate-400">Email changes are managed through the signed-in account.</span>}</label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Major <span className="text-rose-500">{mode === "create" ? "*" : ""}</span></span><select name="major" required={mode === "create"} defaultValue={user?.major ?? ""} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"><option value="">Choose major</option><option value="CS">CS · Computer Science</option><option value="CT">CT · Computer Technology</option></select></label>
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Academic year <span className="text-rose-500">{mode === "create" ? "*" : ""}</span></span><input name="academic_year" required={mode === "create"} defaultValue={user?.academic_year ?? ""} inputMode="numeric" pattern="[0-9]{4}-[0-9]{4}" placeholder="2022-2023" title="Use the format 2022-2023" className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100" /></label>
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Roll number <span className="text-rose-500">{mode === "create" ? "*" : ""}</span></span><input name="roll_no" required={mode === "create"} defaultValue={user?.roll_no ?? ""} pattern="STU\([0-9]{2}-[0-9]{2}\)-[0-9]{3}" placeholder="STU(22-23)-065" title="Use the format STU(22-23)-065" className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none transition placeholder:font-sans placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100" /></label>
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Gender <span className="text-rose-500">{mode === "create" ? "*" : ""}</span></span><select name="gender" required={mode === "create"} defaultValue={user?.gender ?? ""} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"><option value="">Choose gender</option><option value="male">Male</option><option value="female">Female</option></select></label>
        </div>
        {mode === "create" ? (
          <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">A secure account invitation will be emailed to this address. The student will set a password and complete email verification before signing in.</div>
        ) : (
          <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">Update the student’s university record. Login credentials remain managed securely by Supabase Auth.</div>
        )}
        <ModalActions busy={busy} onClose={close} submitLabel={mode === "create" ? "Send student invitation" : "Save student record"} />
      </form>
    </ModalFrame>
  );
}
