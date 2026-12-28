import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const OTP_SESSION_COOKIE = "facebridge_otp_session";
export const OTP_PENDING_COOKIE = "facebridge_otp_pending";
export const OTP_PENDING_SECONDS = 10 * 60;
export const OTP_SESSION_SECONDS = 12 * 60 * 60;

function getOtpSecret() {
  const secret = process.env.AUTH_OTP_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_OTP_SECRET must be set to a random value with at least 32 characters.");
  }
  return secret;
}

function signature(value: string) {
  return createHmac("sha256", getOtpSecret()).update(value).digest("hex");
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function signedValue(payload: string) {
  return `${payload}.${signature(payload)}`;
}

function verifySignedValue(value: string | undefined | null, expectedPrefix: string) {
  if (!value) return null;
  const splitAt = value.lastIndexOf(".");
  if (splitAt < 1) return null;
  const payload = value.slice(0, splitAt);
  const suppliedSignature = value.slice(splitAt + 1);
  if (!payload.startsWith(expectedPrefix) || !safeEqual(signature(payload), suppliedSignature)) return null;
  return payload;
}

export function createPendingOtpCookie(userId: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + OTP_PENDING_SECONDS;
  const payload = `pending|${userId}|${expiresAt}`;
  return { value: signedValue(payload), maxAge: OTP_PENDING_SECONDS };
}

export function verifyPendingOtpCookie(value: string | undefined | null) {
  const payload = verifySignedValue(value, "pending|");
  if (!payload) return null;
  const [, userId, expiresAt] = payload.split("|");
  if (!userId || Number(expiresAt) <= Math.floor(Date.now() / 1000)) return null;
  return userId;
}

export function createOtpSessionCookie(userId: string, sessionId: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + OTP_SESSION_SECONDS;
  const payload = `session|${userId}|${sessionId}|${expiresAt}`;
  return { value: signedValue(payload), maxAge: OTP_SESSION_SECONDS };
}

export function verifyOtpSessionCookie(value: string | undefined | null, userId: string, sessionId: string) {
  const payload = verifySignedValue(value, "session|");
  if (!payload) return false;
  const [, storedUserId, storedSessionId, expiresAt] = payload.split("|");
  return storedUserId === userId
    && storedSessionId === sessionId
    && Number(expiresAt) > Math.floor(Date.now() / 1000);
}
