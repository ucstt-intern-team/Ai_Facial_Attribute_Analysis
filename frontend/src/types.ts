export type AppRole = "student_affairs" | "student";
export type AppTab =
  | "overview"
  | "users"
  | "search"
  | "video-search"
  | "face-matching"
  | "face"
  | "notices"
  | "notifications"
  | "setting"
  | "about";

export type NotificationCategory = "security" | "workspace" | "notice";

export type NotificationRow = {
  id: string;
  user_id: string;
  category: NotificationCategory;
  event_type: string;
  title: string;
  message: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

export type UserRow = {
  id: number;
  auth_user_id: string | null;
  name: string;
  email: string;
  role: AppRole;
  major: "CS" | "CT" | null;
  academic_year: string | null;
  roll_no: string | null;
  gender: "male" | "female" | null;
  face_enrolled_at: string | null;
  created_at: string | null;
  invite_status?: "pending" | "sent" | "failed" | "active";
};

export type UserInput = {
  name: string;
  email: string;
  major: "CS" | "CT" | "";
  academic_year: string;
  roll_no: string;
  gender: "male" | "female" | "";
};

export type NoticeRow = {
  id: string;
  title: string;
  body: string;
  published: boolean;
  created_at: string;
  created_by: string | null;
};

export type ToastMessage = {
  kind: "success" | "error" | "info";
  message: string;
};
