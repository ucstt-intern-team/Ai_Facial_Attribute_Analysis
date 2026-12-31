
import {
  AlertCircle,
  Bell,
  Building2,
  FilePenLine,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserMinus,
  UserPlus,
  UserRoundPen,
} from "lucide-react";

import type { NotificationRow } from "@/types";

export function getNotificationIcon(notification: NotificationRow) {
  const event = `${notification.event_type} ${notification.title}`
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  // Unsuccessful Sign In - Red
  if (
    event.includes("unsuccessful_sign_in") ||
    event.includes("failed_sign_in") ||
    event.includes("signin_failed") ||
    event.includes("login_failed") ||
    event.includes("sign_in_failed") ||
    event.includes("incorrect_password") ||
    event.includes("invalid_password") ||
    event.includes("failed_login") ||
    event.includes("unsuccessful_login")
  ) {
    return {
      Icon: AlertCircle,
      iconClass: "text-red-600 dark:text-red-400",
      bgClass: "bg-red-50 dark:bg-red-950",
    };
  }

  // User Removed - Red
  if (
    event.includes("user_removed") ||
    event.includes("user_deleted") ||
    event.includes("member_removed") ||
    event.includes("member_deleted") ||
    event.includes("remove_user") ||
    event.includes("delete_user")
  ) {
    return {
      Icon: UserMinus,
      iconClass: "text-red-600 dark:text-red-400",
      bgClass: "bg-red-50 dark:bg-red-950",
    };
  }

  // User Added / Invited - Green
  if (
    event.includes("user_invited") ||
    event.includes("user_added") ||
    event.includes("user_created") ||
    event.includes("member_invited") ||
    event.includes("member_added") ||
    event.includes("invite_user") ||
    event.includes("add_user")
  ) {
    return {
      Icon: UserPlus,
      iconClass: "text-green-700 dark:text-green-300",
      bgClass: "bg-green-50 dark:bg-green-950",
    };
  }

  // Access Role Changed - Purple
  if (
    event.includes("access_role_changed") ||
    event.includes("role_changed") ||
    event.includes("role_updated") ||
    event.includes("user_role_updated") ||
    event.includes("permission_changed") ||
    event.includes("permissions_updated") ||
    event.includes("access_level_changed")
  ) {
    return {
      Icon: ShieldCheck,
      iconClass: "text-violet-700 dark:text-violet-300",
      bgClass: "bg-violet-50 dark:bg-violet-950",
    };
  }

  // Student Record Updated - Blue
  if (
    event.includes("student_record_updated") ||
    event.includes("student_updated") ||
    event.includes("student_record_changed")
  ) {
    return {
      Icon: FilePenLine,
      iconClass: "text-blue-700 dark:text-blue-300",
      bgClass: "bg-blue-50 dark:bg-blue-950",
    };
  }

  // Profile Updated - Blue
  if (
    event.includes("profile_updated") ||
    event.includes("profile_changed") ||
    event.includes("profile_picture_updated") ||
    event.includes("username_changed") ||
    event.includes("avatar_updated")
  ) {
    return {
      Icon: UserRoundPen,
      iconClass: "text-blue-700 dark:text-blue-300",
      bgClass: "bg-blue-50 dark:bg-blue-950",
    };
  }

  // Successful Sign Out - Slate
  if (
    event.includes("sign_out") ||
    event.includes("signed_out") ||
    event.includes("logout")
  ) {
    return {
      Icon: LogOut,
      iconClass: "text-slate-600 dark:text-slate-300",
      bgClass: "bg-slate-100 dark:bg-slate-800",
    };
  }

  // Successful Sign In - Green
  if (
    event.includes("sign_in") ||
    event.includes("signed_in") ||
    event.includes("signin") ||
    event.includes("login")
  ) {
    return {
      Icon: LogIn,
      iconClass: "text-green-700 dark:text-green-300",
      bgClass: "bg-green-50 dark:bg-green-950",
    };
  }

  // Other Security Notifications - Amber
  if (notification.category === "security") {
    return {
      Icon: ShieldAlert,
      iconClass: "text-amber-700 dark:text-amber-300",
      bgClass: "bg-amber-50 dark:bg-amber-950",
    };
  }

  // Notice Notifications - Emerald
  if (notification.category === "notice") {
    return {
      Icon: Bell,
      iconClass: "text-emerald-700 dark:text-emerald-300",
      bgClass: "bg-emerald-50 dark:bg-emerald-950",
    };
  }

  // Other Workspace Notifications - Blue
  return {
    Icon: Building2,
    iconClass: "text-blue-700 dark:text-blue-300",
    bgClass: "bg-blue-50 dark:bg-blue-950",
  };
}
