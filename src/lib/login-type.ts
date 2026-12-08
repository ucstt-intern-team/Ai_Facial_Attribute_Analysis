import type { AppRole } from "@/types";

export const LOGIN_TYPE_STORAGE_KEY = "deepfaces-login-type";

export function saveLoginType(role: AppRole) {
  try {
    window.localStorage.setItem(LOGIN_TYPE_STORAGE_KEY, role);
  } catch {
    // The database role remains authoritative if browser storage is unavailable.
  }
}

export function clearLoginType() {
  try {
    window.localStorage.removeItem(LOGIN_TYPE_STORAGE_KEY);
  } catch {
    // Signing out should still complete if browser storage is unavailable.
  }
}

export function readLoginType(): AppRole {
  try {
    return window.localStorage.getItem(LOGIN_TYPE_STORAGE_KEY) === "admin" ? "admin" : "user";
  } catch {
    return "user";
  }
}
