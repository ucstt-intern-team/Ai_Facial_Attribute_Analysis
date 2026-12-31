"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { ModalActions, ModalFrame } from "@/components/ui";
import { STUDENT_GENDERS, STUDENT_MAJORS, validateStudentFields, type StudentFieldErrors } from "@/lib/student-record-validation";
import type { UserInput, UserRow } from "@/types";

type Props = { mode: "create" | "update"; user?: UserRow; busy: boolean; onClose: () => void; onSave: (input: UserInput) => void };

export default function UserFormDialog({ mode, user, busy, onClose, onSave }: Props) {
  const [values, setValues] = useState({
    name: user?.name ?? "",
    academic_year: user?.academic_year ?? "",
    roll_no: user?.roll_no ?? "",
  });
  const [touched, setTouched] = useState<Partial<Record<keyof typeof values, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const errors = validateStudentFields(values, mode === "create");
  function fieldProps(field: keyof typeof values) {
    return {
      name: field,
      value: values[field],
      error: submitted || touched[field] ? errors[field] : undefined,
      onChange: (value: string) => setValues((current) => ({ ...current, [field]: value })),
      onBlur: () => setTouched((current) => ({ ...current, [field]: true })),
    };
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const element = event.currentTarget;
    const firstError = (["name", "academic_year", "roll_no"] as const).find((field) => errors[field]);
    if (firstError) {
      (element.elements.namedItem(firstError) as HTMLInputElement | null)?.focus();
      return;
    }
    for (const field of ["email", "major", "gender"]) {
      const input = element.elements.namedItem(field) as HTMLInputElement | HTMLSelectElement | null;
      if (input && !input.reportValidity()) return;
    }
    const form = new FormData(element);
    onSave({
      name: values.name,
      email: String(form.get("email") || "").trim().toLowerCase(),
      major: String(form.get("major") || "") as UserInput["major"],
      academic_year: values.academic_year,
      roll_no: values.roll_no,
      gender: String(form.get("gender") || "") as UserInput["gender"],
    });
  }

  const close = busy ? () => undefined : onClose;
  const title = mode === "create" ? "Invite a student" : "Edit student record";

  return (
    <ModalFrame title={title} onClose={close} width="max-w-[480px]">
      <form key={`user-${mode}-${user?.id ?? "new"}`} noValidate onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        <ValidatedStudentInput {...fieldProps("name")} label="Username" placeholder="e.g. TaylorMorgan" required />
        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Email address <span className="text-rose-500">*</span></span><input name="email" required type="email" maxLength={150} defaultValue={user?.email || ""} autoComplete="email" placeholder="taylor@company.com" readOnly={mode === "update"} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50 read-only:bg-slate-50 read-only:text-slate-500 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950 dark:read-only:bg-slate-800 dark:read-only:text-slate-400" />{mode === "update" && <span className="mt-1.5 block text-[11px] text-slate-500 dark:text-slate-400">Email changes are managed through the signed-in account.</span>}</label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Major <span className="text-rose-500">{mode === "create" ? "*" : ""}</span></span><select name="major" required={mode === "create"} defaultValue={user?.major ?? ""} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"><option value="">Choose major</option>{STUDENT_MAJORS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
          <ValidatedStudentInput {...fieldProps("academic_year")} label="Academic year" placeholder="2022-2023" required={mode === "create"} />
          <ValidatedStudentInput {...fieldProps("roll_no")} label="Roll number" placeholder="STU(22-23)-065" required={mode === "create"} />
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Gender <span className="text-rose-500">{mode === "create" ? "*" : ""}</span></span><select name="gender" required={mode === "create"} defaultValue={user?.gender ?? ""} className="block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"><option value="">Choose gender</option>{STUDENT_GENDERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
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

function ValidatedStudentInput({ name, label, value, error, onChange, onBlur, placeholder, required }: {
  name: keyof StudentFieldErrors;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  placeholder: string;
  required: boolean;
}) {
  const errorId = `student-field-${name}-error`;
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      <input
        name={name}
        value={value}
        required={required}
        maxLength={name === "name" ? 100 : name === "academic_year" ? 9 : 14}
        pattern={name === "name" ? "\\S+" : undefined}
        autoComplete={name === "name" ? "off" : undefined}
        autoCapitalize={name === "roll_no" ? "characters" : "none"}
        spellCheck={false}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onBlur={onBlur}
        onChange={(event) => onChange(name === "roll_no" ? event.target.value.toUpperCase() : event.target.value)}
        className={`block min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 dark:bg-slate-950 dark:text-slate-100 ${error ? "border-rose-500 focus:ring-rose-100 dark:focus:ring-rose-950" : "border-slate-200 focus:border-blue-300 focus:ring-blue-50 dark:border-slate-600 dark:focus:ring-blue-950"}`}
      />
      {error && <span id={errorId} role="alert" className="mt-1.5 block text-xs leading-5 text-rose-700 dark:text-rose-300">{error}</span>}
    </label>
  );
}
