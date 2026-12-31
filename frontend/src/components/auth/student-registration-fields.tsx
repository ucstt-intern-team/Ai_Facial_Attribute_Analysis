"use client";

import {
  STUDENT_GENDERS,
  STUDENT_MAJORS,
  type RegistrationFieldErrors,
  type StudentRegistrationDetails,
} from "@/lib/student-record-validation";

type Props = {
  values: StudentRegistrationDetails;
  errors: RegistrationFieldErrors;
  onChange: (field: keyof StudentRegistrationDetails, value: string) => void;
  onBlur: (field: keyof StudentRegistrationDetails) => void;
};

const fieldClass = "h-12 w-full rounded-xl border bg-white/[0.045] px-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/60 focus:ring-4 focus:ring-cyan-400/10";

export default function StudentRegistrationFields({ values, errors, onChange, onBlur }: Props) {
  const fields: {
    key: keyof StudentRegistrationDetails;
    label: string;
    placeholder: string;
    options?: readonly { value: string; label: string }[];
    maxLength?: number;
  }[] = [
    { key: "major", label: "Major", placeholder: "Choose major", options: STUDENT_MAJORS },
    { key: "academic_year", label: "Academic year", placeholder: "2022-2023", maxLength: 9 },
    { key: "roll_no", label: "Roll number", placeholder: "STU(22-23)-065", maxLength: 14 },
    { key: "gender", label: "Gender", placeholder: "Choose gender", options: STUDENT_GENDERS },
  ];
  return (
    <fieldset className="space-y-3 rounded-2xl border border-white/10 p-4">
      <legend className="px-2 text-xs font-semibold uppercase tracking-wide text-cyan-300">Student details</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ key, label, placeholder, options, maxLength }) => {
          const id = `signup-${key}`;
          const error = errors[key];
          const props = {
            id, name: key, required: true, value: values[key],
            "aria-invalid": Boolean(error),
            "aria-describedby": error ? `${id}-error` : undefined,
            onBlur: () => onBlur(key),
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
              onChange(key, key === "roll_no" ? event.target.value.toUpperCase() : event.target.value),
            className: `${fieldClass} ${error ? "border-rose-400" : "border-white/15"}`,
          };
          return <div key={key} className="min-w-0">
            <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-slate-300">{label} <span className="text-rose-300">*</span></label>
            {options ? (
              <select {...props} className={`${props.className} bg-[#142131]`}>
                <option value="">{placeholder}</option>
                {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : (
              <input {...props} placeholder={placeholder} maxLength={maxLength} autoComplete="off" spellCheck={false} />
            )}
            {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-rose-300">{error}</p>}
          </div>;
        })}
      </div>
    </fieldset>
  );
}
