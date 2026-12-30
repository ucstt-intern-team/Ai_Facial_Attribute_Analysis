import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

// Preserve leftover objects locally before removing them. Preview is the default.
const apply = process.argv.includes("--apply");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Missing Supabase server configuration.");
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const root = resolve(process.env.SSRS_PRIVATE_STORAGE_DIR?.trim() || "private-storage", "legacy-archive", "recognition-images");
const bucket = db.storage.from("recognition-images");
const references = [];
for (let offset = 0; ; offset += 1000) {
  const { data, error } = await db.from("recognition_history").select("image_path")
    .not("image_path", "is", null).order("id").range(offset, offset + 999);
  if (error) throw error;
  references.push(...data.map((row) => row.image_path));
  if (data.length < 1000) break;
}
async function listObjects(prefix = "") {
  const paths = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await bucket.list(prefix, { limit: 1000, offset });
    if (error) throw error;
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) paths.push(path);
      else paths.push(...await listObjects(path));
    }
    if (data.length < 1000) break;
  }
  return paths;
}
const objects = await listObjects();
let archived = 0;
let skipped = 0;
for (const path of objects) {
  // Keep any object still referenced by a history row, including older URLs.
  if (references.some((ref) => typeof ref === "string" && (ref === path || ref.endsWith(`/${path}`)))) {
    skipped++;
    continue;
  }
  if (!apply) continue;
  const { data, error } = await bucket.download(path);
  if (error || !data) throw error || new Error("Could not download an object.");
  const bytes = Buffer.from(await data.arrayBuffer());
  const name = createHash("sha256").update(path).digest("hex");
  const file = resolve(root, `${name}.bin`);
  const metadata = resolve(root, `${name}.json`);
  await mkdir(root, { recursive: true });
  try { await writeFile(file, bytes, { flag: "wx" }); }
  catch (cause) { if (cause.code !== "EEXIST") throw cause; }
  if (!(await readFile(file)).equals(bytes)) throw new Error("An existing archive differs from the cloud copy.");
  await writeFile(metadata, JSON.stringify({ bucket: "recognition-images", path, file: `${name}.bin` }, null, 2));
  const { error: removeError } = await bucket.remove([path]);
  if (removeError) throw removeError;
  archived++;
}
console.log(`Remaining objects found: ${objects.length}. Still referenced: ${skipped}. Archived and removed: ${archived}.`);
if (apply && skipped === 0) {
  const { error } = await db.storage.deleteBucket("recognition-images");
  console.log(error ? `Bucket kept: ${error.message}` : "Removed empty recognition-images bucket.");
}
