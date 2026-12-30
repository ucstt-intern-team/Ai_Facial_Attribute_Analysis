# Local image storage

SSRS saves profile pictures and recognition-history images on the Next.js server's filesystem. The account metadata stores `avatar_path` and recognition history stores `image_path` as relative paths. New uploads do not use Supabase Storage.

## Folder layout

From the `frontend` directory, files are saved under `private-storage`:

```text
private-storage/
  student/<account-id>/profile/<image-id>.jpg
  student/<account-id>/recognition/<image-id>.png
  student_affairs/<account-id>/profile/<image-id>.jpg
  student_affairs/<account-id>/recognition/<image-id>.webp
```

The extension depends on the uploaded image. This folder is excluded from Git. The app serves images through its own routes. A missing profile image falls back to initials, and a missing history image shows a message while retaining the analysis.

To use another persistent directory, set `SSRS_PRIVATE_STORAGE_DIR` in `frontend/.env` and restart the Next.js server. Use an absolute directory path if the server might start from a different working directory. The server needs read and write access. Back up this directory together with the database. A deployment with multiple server instances needs a shared persistent volume. An ephemeral filesystem will lose images when the instance is replaced.

## Existing Supabase images

The migration tools run from `frontend` using the server settings in `.env`. They preview changes unless `--apply` is supplied.

```powershell
node --env-file=.env scripts/migrate-legacy-media.mjs
node --env-file=.env scripts/migrate-legacy-media.mjs --apply
```

The migration copies referenced legacy images, checks the local copy, and updates the stored path. It leaves the original cloud files in place. To preview cloud files that are byte-for-byte duplicates of currently referenced local files:

```powershell
node --env-file=.env scripts/clean-verified-legacy-media.mjs
```

After verifying the local files and backups, the following removes those verified duplicates and attempts to remove the two buckets if they are empty. Files without a matching referenced local copy are left alone for manual review.

```powershell
node --env-file=.env scripts/clean-verified-legacy-media.mjs --apply --remove-empty-buckets
```

Run these commands only against the intended Supabase project. Removing cloud copies is permanent. The migration also supports `--apply --remove-legacy` to remove successfully copied source objects during the initial migration.

Unreferenced recognition images can be preserved separately before removing the old bucket. Preview with the first command. The second command downloads each unreferenced object, verifies its local copy, records its original location in a JSON file, and removes the cloud object.

```powershell
node --env-file=.env scripts/archive-unreferenced-recognition-media.mjs
node --env-file=.env scripts/archive-unreferenced-recognition-media.mjs --apply
```

These archived files are under `private-storage/legacy-archive/recognition-images` or the equivalent configured directory. They are not displayed in the app. Review them before deciding whether to retain them.

## Registry view

The registry keeps its search, filters, page and filter-panel state in the current browser tab, separately for each signed-in account. Saving a record restores the edited row's focus and scroll position. If a change makes the row no longer match the active filter, it remains visible temporarily so the user can review the change. Changing the search, filters or page removes that temporary row.
