import type { AppRole } from "@/types";
import { addDays, isValid, parseISO } from "date-fns";

export const LOGIN_TYPE_STORAGE_KEY = "deepfaces-login-type";
export const LOGIN_EXPIRY_STORAGE_KEY = "deepfaces-login-expires-at";
export const AUTH_OTP_EMAIL_STORAGE_KEY = "facebridge-auth-otp-email";
export const AUTH_OTP_EXPIRES_AT_STORAGE_KEY = "facebridge-auth-otp-expires-at";
export const LOGIN_SESSION_DAYS = 15;

export function startAuthOtpCountdown(expiresInSeconds: number): number {
  const expiresAt = Date.now() + Math.max(0, expiresInSeconds) * 1000;
  try {
    window.sessionStorage.setItem(AUTH_OTP_EXPIRES_AT_STORAGE_KEY, String(expiresAt));
  } catch {
    // The countdown still runs for the current page if browser storage is unavailable.
  }
  return expiresAt;
}

export function readAuthOtpExpiry(): number | null {
  try {
    const expiresAt = Number(window.sessionStorage.getItem(AUTH_OTP_EXPIRES_AT_STORAGE_KEY));
    return Number.isFinite(expiresAt) && expiresAt > 0 ? expiresAt : null;
  } catch {
    return null;
  }
}

export function clearAuthOtpExpiry() {
  try {
    window.sessionStorage.removeItem(AUTH_OTP_EXPIRES_AT_STORAGE_KEY);
  } catch {
    // OTP verification can still complete if browser storage is unavailable.
  }
}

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
    return window.localStorage.getItem(LOGIN_TYPE_STORAGE_KEY) === "student_affairs"
      || window.localStorage.getItem(LOGIN_TYPE_STORAGE_KEY) === "admin"
      ? "student_affairs"
      : "student";
  } catch {
    return "student";
  }
}
