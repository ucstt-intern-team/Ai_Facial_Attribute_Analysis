export type StudentFieldErrors = Partial<Record<"name" | "academic_year" | "roll_no", string>>;

export function validateStudentFields(
  values: { name: string; academic_year: string; roll_no: string },
  requireAcademicFields = false,
): StudentFieldErrors {
  const errors: StudentFieldErrors = {};
  if (!values.name || values.name.length > 100 || /\s/.test(values.name)) {
    errors.name = "Enter a username of up to 100 characters without spaces or other whitespace.";
  }

  const year = /^(\d{4})-(\d{4})$/.exec(values.academic_year);
  const roll = /^STU\((\d{2})-(\d{2})\)-\d{3}$/.exec(values.roll_no);
  if (!values.academic_year && requireAcademicFields) {
    errors.academic_year = "Enter an academic year, for example 2022-2023.";
  } else if (values.academic_year && (!year || Number(year[2]) !== Number(year[1]) + 1)) {
    errors.academic_year = "Use consecutive years in YYYY-YYYY format, for example 2022-2023.";
  }
  if (!values.roll_no && requireAcademicFields) {
    errors.roll_no = "Enter a roll number, for example STU(22-23)-065.";
  } else if (values.roll_no && !roll) {
    errors.roll_no = "Use STU(22-23)-065: two digits per year and three digits after the final hyphen.";
  } else if (year && roll && (year[1].slice(-2) !== roll[1] || year[2].slice(-2) !== roll[2])) {
    errors.roll_no = "The years in the roll number must match the academic year.";
  }
  return errors;
}
