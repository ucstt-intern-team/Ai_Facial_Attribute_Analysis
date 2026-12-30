import "server-only";

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, extname, isAbsolute, join, resolve, sep } from "node:path";
import type { AppRole } from "@/types";

export type PrivateMediaKind = "profile" | "recognition";

function mediaRoot() {
  const configured = process.env.SSRS_PRIVATE_STORAGE_DIR?.trim();
  return configured
    ? resolve(/*turbopackIgnore: true*/ configured)
    : join(process.cwd(), "private-storage");
}

export function mediaExtension(mimeType: string) {
  if (mimeType === "image/jpeg") return "jpg";
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return null;
}

export function mediaContentType(path: string) {
  const extension = extname(path).toLowerCase();
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  return "image/jpeg";
}

export async function writePrivateMedia(input: {
  userId: string;
  role: AppRole;
  kind: PrivateMediaKind;
  file: File;
  maxBytes: number;
}) {
  if (!/^[0-9a-f-]{36}$/i.test(input.userId)) throw new Error("This account has an invalid ID.");
  const extension = mediaExtension(input.file.type);
  if (!extension) throw new Error("Choose a JPEG, PNG, or WebP image.");
  if (input.file.size < 1 || input.file.size > input.maxBytes) throw new Error("The image is empty or larger than the allowed size.");

  const relativePath = `${input.role}/${input.userId}/${input.kind}/${randomUUID()}.${extension}`;
  const absolutePath = resolveOwnedMediaPath(relativePath, input.userId, input.kind);
  if (!absolutePath) throw new Error("The image path could not be created safely.");
  await mkdir(/*turbopackIgnore: true*/ dirname(absolutePath), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ absolutePath, Buffer.from(await input.file.arrayBuffer()), { flag: "wx" });
  return relativePath;
}

export function resolveOwnedMediaPath(relativePath: unknown, userId: string, kind: PrivateMediaKind) {
  if (typeof relativePath !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) return null;
  const normalized = relativePath.replaceAll("\\", "/");
  const match = normalized.match(/^((?:student|student_affairs))\/([0-9a-f-]{36})\/(profile|recognition)\/([0-9a-f-]{36})\.(jpg|png|webp)$/i);
  if (!match || match[2].toLowerCase() !== userId.toLowerCase() || match[3] !== kind) return null;
  const root = mediaRoot();
  const absolutePath = resolve(/*turbopackIgnore: true*/ root, ...normalized.split("/"));
  if (isAbsolute(normalized) || !absolutePath.startsWith(`${root}${sep}`)) return null;
  return absolutePath;
}

export async function removePrivateMedia(path: string, userId: string, kind: PrivateMediaKind) {
  const absolutePath = resolveOwnedMediaPath(path, userId, kind);
  if (!absolutePath) throw new Error("The saved image path is invalid.");
  try {
    await unlink(/*turbopackIgnore: true*/ absolutePath);
  } catch (error) {
    if (isMissingMedia(error)) return;
    throw error;
  }
}

export async function readPrivateMedia(path: string, userId: string, kind: PrivateMediaKind) {
  const absolutePath = resolveOwnedMediaPath(path, userId, kind);
  if (!absolutePath) return null;
  try {
    return await readFile(/*turbopackIgnore: true*/ absolutePath);
  } catch (error) {
    if (isMissingMedia(error)) return null;
    throw error;
  }
}

function isMissingMedia(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error
    && (error.code === "ENOENT" || error.code === "ENOTDIR");
}
