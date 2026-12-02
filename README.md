# DeepFaces Identity Platform

A Next.js, React, TypeScript, and Tailwind dashboard with Supabase email/password authentication, role-based access, user and task CRUD, and a Python/DeepFace face-enrollment service.

## What changed

- The dashboard is available at `/home`. Unauthenticated visitors are sent to `/login`; `/register` creates a Supabase Auth account and then presents face enrollment before opening the workspace.
- `public.users.id` stays an integer so the existing `tasks.user_id` relationship keeps working. `auth_user_id` links that row to `auth.users`, `role` is `admin` or `user`, and `face_enrolled_at` tracks enrollment.
- New accounts start as `user`. Admins can change linked account roles in **Identity registry**. The admin and user views share one dashboard and receive different sidebar tabs.
- Users can view and manage their own tasks and face profile. Admins can manage directory records, roles, and the full task queue. Row Level Security is the database enforcement layer.
- Face enrollment is part of account creation at `/register`. It captures forward, left, right, up, and down poses. The Python service checks that sequence, creates five normalized, pose-labeled `Facenet512` embeddings with DeepFace, and stores only those vectors in `public.face_profiles`. Captured images are not saved.
- The login screen offers email/password or webcam face verification. Face login requires the account email and a short random head-pose challenge. After a successful match, the server creates a one-time Supabase magic-link token and the browser exchanges it for a normal Supabase session.
- `src/app/globals.css` remains the Tailwind 4 entry point. Form and control styling is written with Tailwind classes instead of custom component CSS rules.

## Update the Supabase database

1. Open **Supabase → SQL Editor** for your existing project.
2. Run [`supabase/setup.sql`](./supabase/setup.sql). It adds the Auth UUID link, roles, face enrollment timestamp, `face_profiles`, the Auth signup trigger, and role-aware RLS policies. It keeps the integer user ID used by tasks.
3. In **Authentication → URL Configuration → Redirect URLs**, allow `http://localhost:3000/**` (or your local URL pattern). Create your account at `/register` and confirm the email if your Supabase project requires it. The confirmation link returns directly to the registration enrollment step.
4. In the SQL Editor, promote your own account to the first admin. Replace the email below with your signup email:

   ```sql
   update public.users
   set role = 'admin'
   where lower(email) = lower('you@example.com')
     and auth_user_id is not null;
   ```

   The SQL Editor uses database-owner access. Do not make every signup an admin. Later, admins can update account roles from the dashboard.

## Use one environment file

Copy `.env.example` to the repository root as `.env.local` and fill in your existing Supabase project values. Next.js and Python both read this same file. Never commit `.env.local`, and never add the service role key to a `NEXT_PUBLIC_` variable.

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
FACE_SERVICE_URL=http://127.0.0.1:8001
```

The publishable key is used by the browser with RLS. The service role key is used only by the server routes and Python service to write face embeddings and delete Auth accounts.

## Run the project locally on Windows

Open two PowerShell terminals at the repository root.

### Terminal 1: Next.js

```powershell
npm install
npm run dev
```

Open <http://localhost:3000/register> to create an account or <http://localhost:3000/login> to sign in. Registration continues to face enrollment before opening <http://localhost:3000/home>. If email confirmation is enabled, confirm the email and the browser returns to the registration enrollment step.

### Terminal 2: DeepFace service

Use Python 3.12 (64-bit), which is installed on this machine and supported by the pinned MediaPipe dependency:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r python/face_service/requirements.txt
python -m uvicorn main:app --app-dir python/face_service --reload --port 8001
```

The service loads the same root `.env.local`. DeepFace downloads its model weights the first time it runs, so that first enrollment can take longer. Camera access is supported on `localhost` and HTTPS.

## Project layout

```text
src/app/
  (auth)/login/page.tsx
  (auth)/register/page.tsx
  (workspace)/home/page.tsx
  api/face/challenge/route.ts
  api/face/enroll/route.ts        # Authenticated Next.js proxy to Python
  api/face/verify/route.ts        # Face match and one-time Supabase session
  api/admin/users/[authUserId]/route.ts
  globals.css                    # Tailwind and shadcn theme entry point
src/components/
  auth-screen.tsx
  face-sign-in.tsx               # Webcam challenge on the login page
  dashboard.tsx                  # Session, role, and CRUD controller
  dashboard-shell.tsx            # Shared role-aware sidebar
  face-enrollment.tsx            # Guided five-pose camera capture
  tasks/                         # Task read/create/update/delete components
  users/                         # User directory and role controls
python/face_service/
  main.py                        # FastAPI, MediaPipe pose check, DeepFace vectors
  requirements.txt
supabase/setup.sql                # Migration-safe setup and RLS policies
```

## Scope and security details

- Password sign-in remains available. Face sign-in uses a short random pose challenge and compares the forward frame with the enrolled forward embedding before requesting a one-time Supabase session.
- The random movement check is a prototype anti-replay step, not strong liveness detection or anti-spoofing. The Python attempt limits are in-memory and reset when the service restarts. Do not treat this face-only sign-in as production-grade authentication without stronger liveness checks, persistent rate limiting, and security testing.
- The vector table has RLS enabled and no browser policies. Only the Python service uses the service key to write vectors. Do not return stored embeddings to the client.
- Existing rows without an Auth account remain directory-only identities. To assign a login role, the person must register through Supabase Auth so the `auth_user_id` link exists.
