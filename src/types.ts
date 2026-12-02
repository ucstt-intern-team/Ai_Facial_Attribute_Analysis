export type AppRole = "admin" | "user";
export type AppTab = "overview" | "tasks" | "users" | "face" |"setting" | "search";

export type UserRow = {
  id: number;
  auth_user_id: string | null;
  name: string;
  email: string;
  role: AppRole;
  face_enrolled_at: string | null;
  created_at: string | null;
};

export type TaskRow = {
  id: number;
  user_id: number;
  title: string;
  description: string | null;
  status: string | null;
  created_at: string | null;
};

export type TaskStatus = "pending" | "in_progress" | "completed";

export type TaskFilter = "all" | TaskStatus;

export type TaskInput = {
  title: string;
  description: string | null;
  status: TaskStatus;
  user_id: number;
};

export type UserInput = {
  name: string;
  email: string;
};

export type ToastMessage = {
  kind: "success" | "error" | "info";
  message: string;
};
