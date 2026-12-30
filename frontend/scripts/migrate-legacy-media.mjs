import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

// Run from frontend with Node's --env-file=.env. No changes are made without --apply.
const apply = process.argv.includes("--apply");
const removeLegacy = process.argv.includes("--remove-legacy");
if (removeLegacy && !apply) throw new Error("--remove-legacy requires --apply.");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Missing Supabase server configuration.");
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const root = resolve(process.env.SSRS_PRIVATE_STORAGE_DIR?.trim() || "private-storage");
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const roles = new Map();
const candidates = [];

async function pages(query) {
  const result = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await query().range(offset, offset + 999);
    if (error) throw error;
    result.push(...data);
    if (data.length < 1000) return result;
  }
}

function avatarObject(value, userId) {
  if (typeof value !== "string") return null;
  try {
    const parsed = new URL(value);
    if (parsed.origin !== new URL(url).origin) return null;
    const match = parsed.pathname.match(/\/storage\/v1\/object\/(?:public|sign)\/avatars\/(.+)$/);
    const path = match && decodeURIComponent(match[1]);
    return path === `${userId}/avatar` ? path : null;
  } catch { return null; }
}

function imageExtension(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  throw new Error("Unsupported image format.");
}

const profiles = await pages(() => db.from("users").select("id,auth_user_id,role").order("id"));
for (const profile of profiles) {
  if (uuid.test(profile.auth_user_id ?? "") && ["student", "student_affairs"].includes(profile.role)) {
    roles.set(profile.auth_user_id, profile.role);
  }
}
for (let page = 1; ; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw error;
  for (const user of data.users) {
    if (user.user_metadata?.avatar_path) continue;
    const path = avatarObject(user.user_metadata?.avatar_url, user.id);
    if (path) candidates.push({ bucket: "avatars", path, userId: user.id, kind: "profile", user });
  }
  if (data.users.length < 1000) break;
}
const history = await pages(() => db.from("recognition_history")
  .select("id,user_id,image_path").not("image_path", "is", null).order("id"));
for (const row of history) {
  const path = row.image_path;
  if (uuid.test(row.user_id ?? "") && typeof path === "string"
    && path.startsWith(`${row.user_id}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp)$/i.test(path)) {
    candidates.push({ bucket: "recognition-images", path, userId: row.user_id, kind: "recognition", row });
  }
}

console.log(`Found ${candidates.length} referenced legacy images. ${apply ? "Applying migration." : "Preview only."}`);
let copied = 0;
let failed = 0;
const completed = new Map();
for (const item of candidates) {
  const source = `${item.bucket}/${item.path}`;
  try {
    const role = roles.get(item.userId);
    if (!role) throw new Error("No matching student or Student Affairs record.");
    const { data: blob, error: downloadError } = await db.storage.from(item.bucket).download(item.path);
    if (downloadError || !blob) throw downloadError || new Error("Image unavailable.");
    const bytes = Buffer.from(await blob.arrayBuffer());
    if (bytes.length > (item.kind === "profile" ? 5 : 10) * 1024 * 1024) throw new Error("Image exceeds the local size limit.");
    const extension = imageExtension(bytes);
    if (!apply) continue;
    const relative = `${role}/${item.userId}/${item.kind}/${randomUUID()}.${extension}`;
    const destination = resolve(root, ...relative.split("/"));
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, bytes, { flag: "wx" });
    if (!(await readFile(destination)).equals(bytes)) throw new Error("Local copy could not be verified.");
    // Keep the local copy if a database response fails, since the update may have completed.
    if (item.kind === "profile") {
      const { error } = await db.auth.admin.updateUserById(item.userId, {
        user_metadata: { ...item.user.user_metadata, avatar_path: relative, avatar_url: "" },
      });
      if (error) throw error;
      const { data, error: verifyError } = await db.auth.admin.getUserById(item.userId);
      if (verifyError || data.user?.user_metadata?.avatar_path !== relative) throw new Error("Profile update could not be verified.");
    } else {
      const { data, error } = await db.from("recognition_history").update({ image_path: relative })
        .eq("id", item.row.id).eq("image_path", item.path).select("image_path").maybeSingle();
      if (error || data?.image_path !== relative) throw error || new Error("History changed during migration.");
    }
    copied++;
    completed.set(source, (completed.get(source) || 0) + 1);
  } catch (error) {
    failed++;
    console.error(`Could not migrate ${item.kind} for account ${item.userId}: ${error.message || "Unknown error"}`);
  }
}
if (removeLegacy) {
  for (const item of candidates) {
    const source = `${item.bucket}/${item.path}`;
    const references = candidates.filter((other) => other.bucket === item.bucket && other.path === item.path).length;
    if (completed.get(source) !== references) continue;
    completed.delete(source);
    const { error } = await db.storage.from(item.bucket).remove([item.path]);
    if (error) {
      failed++;
      console.error(`Could not remove legacy object ${source}: ${error.message}`);
    }
  }
}
console.log(`Local copies committed: ${copied}. Errors: ${failed}.`);
if (failed) process.exitCode = 1;
