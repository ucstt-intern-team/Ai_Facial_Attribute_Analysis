import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

// Preview by default. --apply removes only byte-identical copies with live local references.
const apply = process.argv.includes("--apply");
const removeBuckets = process.argv.includes("--remove-empty-buckets");
if (removeBuckets && !apply) throw new Error("--remove-empty-buckets requires --apply.");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Missing Supabase server configuration.");
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const root = resolve(process.env.SSRS_PRIVATE_STORAGE_DIR?.trim() || "private-storage");
const local = new Map();
const legacyHistory = new Set();
const pattern = /^(student|student_affairs)\/([0-9a-f-]{36})\/(profile|recognition)\/([0-9a-f-]{36})\.(jpg|png|webp)$/i;

async function addLocal(path, userId, kind) {
  const match = typeof path === "string" && path.match(pattern);
  if (!match || match[2].toLowerCase() !== userId.toLowerCase() || match[3] !== kind) return;
  try {
    const bytes = await readFile(resolve(root, ...path.split("/")));
    const group = `${kind}/${userId}`;
    const files = local.get(group) || [];
    files.push(bytes);
    local.set(group, files);
  } catch { /* Missing files must never cause a cloud copy to be removed. */ }
}

for (let page = 1; ; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw error;
  for (const user of data.users) {
    // A remaining legacy URL still needs its cloud object.
    if (user.user_metadata?.avatar_url) continue;
    await addLocal(user.user_metadata?.avatar_path, user.id, "profile");
  }
  if (data.users.length < 1000) break;
}
for (let offset = 0; ; offset += 1000) {
  const { data, error } = await db.from("recognition_history").select("user_id,image_path")
    .not("image_path", "is", null).order("id").range(offset, offset + 999);
  if (error) throw error;
  for (const row of data) {
    if (!row.image_path.match(pattern)) legacyHistory.add(row.image_path);
    await addLocal(row.image_path, row.user_id, "recognition");
  }
  if (data.length < 1000) break;
}

let matched = 0;
let removed = 0;
for (const [group, files] of local) {
  const [kind, userId] = group.split("/");
  const bucket = kind === "profile" ? "avatars" : "recognition-images";
  for (let offset = 0; ; offset += 1000) {
    const { data: objects, error } = await db.storage.from(bucket).list(userId, { limit: 1000, offset });
    if (error) throw error;
    for (const object of objects) {
      if (!object.id) continue;
      const path = `${userId}/${object.name}`;
      if (kind === "profile" && object.name !== "avatar") continue;
      if (kind === "recognition" && legacyHistory.has(path)) continue;
      const { data: blob, error: downloadError } = await db.storage.from(bucket).download(path);
      if (downloadError || !blob) continue;
      const bytes = Buffer.from(await blob.arrayBuffer());
      if (!files.some((file) => file.equals(bytes))) continue;
      matched++;
      if (apply) {
        const { error: removeError } = await db.storage.from(bucket).remove([path]);
        if (removeError) throw removeError;
        removed++;
      }
    }
    // Removing entries changes offsets. Re-list from the beginning after a full page.
    if (objects.length < 1000) break;
    if (apply) throw new Error("Folder contains 1000 or more objects. Review it before continuing.");
  }
}
console.log(`Verified cloud duplicates: ${matched}. Removed: ${removed}.`);
if (removeBuckets) {
  for (const bucket of ["avatars", "recognition-images"]) {
    const { error } = await db.storage.deleteBucket(bucket);
    console.log(error ? `Kept ${bucket}: ${error.message}` : `Removed empty bucket ${bucket}.`);
  }
}
