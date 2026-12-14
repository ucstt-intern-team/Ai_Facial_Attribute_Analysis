import type { AppRole } from "@/types";
import { addDays, isValid, parseISO } from "date-fns";

export const LOGIN_TYPE_STORAGE_KEY = "deepfaces-login-type";
export const LOGIN_EXPIRY_STORAGE_KEY = "deepfaces-login-expires-at";
export const LOGIN_SESSION_DAYS = 15;

export function startLoginExpiry(now = new Date()): Date {
  const expiresAt = addDays(now, LOGIN_SESSION_DAYS);
  try {
    window.localStorage.setItem(LOGIN_EXPIRY_STORAGE_KEY, expiresAt.toISOString());
  } catch {
    // The app still enforces the deadline for the current open session.
  }
  return expiresAt;
}

export function readLoginExpiry(): Date | null {
  try {
    const stored = window.localStorage.getItem(LOGIN_EXPIRY_STORAGE_KEY);
    if (!stored) return null;
    const expiresAt = parseISO(stored);
    return isValid(expiresAt) ? expiresAt : null;
  } catch {
    return null;
  }
}

export function ensureLoginExpiry(): Date {
  return readLoginExpiry() ?? startLoginExpiry();
}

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
    window.localStorage.removeItem(LOGIN_EXPIRY_STORAGE_KEY);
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
