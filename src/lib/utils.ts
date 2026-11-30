import type { TaskRow, UserRow } from "@/types";

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    return String(error.message);
  }
  return "Something went wrong. Please try again.";
}

export function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function prettyStatus(value: string | null) {
  const safeValue = value || "pending";
  return safeValue.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "U";
}

export function getUserById(users: UserRow[]) {
  return new Map(users.map((user) => [user.id, user]));
}

export function countUserTasks(tasks: TaskRow[], userId: number) {
  return tasks.filter((task) => task.user_id === userId).length;
}
