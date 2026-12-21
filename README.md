# DeepFaces Identity Platform

A Next.js, React, TypeScript, Tailwind, Supabase, and Python/DeepFace project for face analysis, account authentication, and identity management.

## Project structure

```text
frontend/
  src/app/                 # Next.js routes and API endpoints
    (auth)/                # Login and registration routes
    (workspace)/           # Workspace routes and page-specific UI
      _components/          # Shared dashboard shell, context, and profile UI
  src/components/auth/     # Login, registration, and face sign-in UI
  src/components/ui/       # Shared interface components
  src/lib/                 # Supabase, auth, and shared helpers
  public/                  # Static assets
  .env                     # Shared local environment values
backend/
  face_service/            # Python, FastAPI, MediaPipe, and DeepFace service
  supabase/setup.sql       # Database schema and row-level security
```

Workspace page code is kept beside its route under `frontend/src/app/(workspace)`. Shared dashboard pieces live in `_components`; Next.js treats underscore-prefixed folders as private, so they do not create URLs. The `(workspace)` route group also does not add a path segment: `/home`, `/setting`, and the other existing URLs stay the same. Root npm scripts forward to the frontend project.

## Authentication workflow

- Registration creates the Supabase Auth account with email and password, then opens guided face enrollment. If email confirmation is required by Supabase, the user confirms the address before enrollment.
- Enrollment checks five head poses (forward, left, right, up, and down). It also captures three consecutive forward-facing samples. MediaPipe Face Mesh checks that there is one face, confirms the requested pose, estimates eye alignment, and crops the face consistently.
- The Python service calculates Facenet512 and ArcFace embeddings for each of the three forward samples, averages the vectors per model, and stores only the two resulting face templates in `public.face_profiles`. It does not save the camera images.
- Login offers email/password or face verification. Face sign-in asks for the account email, opens the camera, and uses a short-lived, single-use challenge bound to that email. During a brief forward-facing capture, the service checks for one face and an open-closed-open eye sequence (a blink), then aligns a frame with open eyes and compares both embedding models. Both model distances must pass their configured thresholds.
- Only after the face matches does the Next.js server confirm the Supabase Auth account and generate an internal, one-time Supabase token. The browser exchanges it for a normal Supabase session. This does not send an OTP email or ask the user to enter a code.
- Email/password remains available for normal sign-in and recovery, including when face enrollment needs to be refreshed.

## Dashboard and database

- The dashboard is available at `/home`. Admin and user roles share one dashboard with role-specific tabs and access enforced by Supabase Row Level Security.
- `public.users.auth_user_id` links each application profile to `auth.users`; `role` is `admin` or `user`; `face_enrolled_at` records enrollment time.
- New accounts receive the `user` role. Promote the first admin from the Supabase SQL Editor after signing up:

  ```sql
  update public.users
  set role = 'admin'
  where lower(email) = lower('you@example.com')
    and auth_user_id is not null;
  ```

## Update the Supabase database

1. Open **Supabase → SQL Editor** for your project.
2. Run [`backend/supabase/setup.sql`](./backend/supabase/setup.sql). It adds the Auth UUID link, roles, face enrollment timestamp, `face_profiles`, face model settings, benchmark summary history, the signup trigger, and role-aware RLS policies.
3. In **Authentication → URL Configuration → Redirect URLs**, allow `http://localhost:3000/**` or your local URL pattern.
4. Create an account at `/register`. If email confirmation is enabled, confirm the address and return to the enrollment page.
5. Promote your own account to `admin` with the SQL above. Do not make every new signup an admin.

## Environment variables

Create `frontend/.env` and add your existing Supabase project values. Next.js reads it from the frontend project, and the Python service reads the same file. Never commit `.env`, and never expose the service role key through a `NEXT_PUBLIC_` variable.

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
FACE_SERVICE_URL=http://127.0.0.1:8001
FACE_BENCHMARK_API_KEY=replace-with-a-long-random-secret
FACE_MATCH_FACENET512_THRESHOLD=1.04
FACE_MATCH_ARCFACE_THRESHOLD=1.13
FACE_API_SECRET=replace-with-a-long-random-secret
# Local fallback. Links use the current request host when opened through ngrok.
APP_BASE_URL=http://localhost:3000
```

The publishable key is used by the browser with RLS. The service role key is used by server-side Next.js routes and the Python service. Set `FACE_BENCHMARK_API_KEY` to the same long, private value for both services; it protects the internal benchmark endpoints. The threshold variables are fallback defaults for maximum L2 distance. Admins can manage the active models and thresholds in **Settings** after running the SQL setup. Changing the active enrollment models requires users to enroll again. Keep `APP_BASE_URL` as the local fallback. Invitation and recovery links use the request host, so opening the app through ngrok produces links for that ngrok host. `next.config.ts` permits `*.ngrok-free.dev` for development, so a rotating tunnel name does not require a code edit. In Supabase **Authentication → URL Configuration**, keep `http://localhost:3000/**` in Redirect URLs. For rotating development tunnels, add `https://*.ngrok-free.dev/**` once; an exact current tunnel URL can be used instead for a narrower allow-list. Keep the Site URL as the fallback and use exact URLs for a stable production site.

The **Settings → Model performance benchmark** compares recognition detectors using images labeled with expected face counts, and compares DeepFace embedding models using labeled same-person/different-person pairs. FaceNet512 and ArcFace use the saved workspace thresholds; other available DeepFace encoders use DeepFace's pre-tuned thresholds and are benchmark candidates only. Model timing includes a separate warm-up measurement. Identity accuracy and false-accept/false-reject rates depend on the supplied test pairs and threshold; they are not a guarantee of real-world performance. Uploaded benchmark images are processed temporarily and are not persisted; only summary metrics are retained in Supabase.

## Run locally on Windows

Open two PowerShell terminals from the project folder.

### Terminal 1: Next.js

```powershell
npm install --prefix frontend
npm run dev
```

Open <http://localhost:3000/register> to create an account or <http://localhost:3000/login> to sign in. Use `/home` after successful sign-in.

### Terminal 2: Python face service

Use the Python version supported by the pinned MediaPipe dependency:

```powershell
py -3.12 -m venv backend/.venv
.\backend\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend/face_service/requirements.txt
python -m uvicorn main:app --app-dir face_service --reload --reload-dir face_service --port 8001
```

The service reads `frontend/.env`. DeepFace downloads model weights on first use, so the first enrollment or sign-in may take longer. Browsers allow camera access on `localhost` and HTTPS.

## Main files

```text
frontend/src/app/
  (auth)/login/page.tsx
  (auth)/register/page.tsx
  (workspace)/home/page.tsx
  api/face/challenge/route.ts    # Starts email-bound face challenge
  api/face/enroll/route.ts       # Authenticated enrollment proxy
  api/face/verify/route.ts       # Confirms match and creates Supabase session
frontend/src/components/auth/
  auth-screen.tsx
  face-sign-in.tsx
frontend/src/app/(workspace)/_components/
  dashboard.tsx
  dashboard-shell.tsx
  workspace-page-context.tsx
  face-enrollment.tsx           # Reused by sign-up and the workspace route
  create-user.tsx
  update-user.tsx
  delete-user.tsx
frontend/src/app/(workspace)/faceenrollment/
  page.tsx
frontend/src/app/(workspace)/home/
  page.tsx
frontend/src/app/(workspace)/identityregistry/
  page.tsx
frontend/src/app/(workspace)/recognition/
  page.tsx
frontend/src/app/(workspace)/setting/
  page.tsx
backend/face_service/
  main.py                        # MediaPipe, DeepFace, Supabase face service
backend/supabase/setup.sql       # Tables, signup trigger, and RLS policies
```

## Security limits

- Face matching is probabilistic. Requiring two model matches makes the decision stricter than a single embedding, but it cannot guarantee that a wrong person will never match. Validate thresholds using genuine users and different-person test samples; do not tune them against only one teammate.
- The blink check is a basic active liveness signal, not proof that a camera feed is genuine. A replayed video containing a blink or camera injection may bypass it. The face flow is suitable as a prototype and needs stronger multi-frame liveness, independent security review, and biometric performance evaluation before high-impact real-world use.
- Python rate limits and challenges are stored in process memory. They reset when the service restarts and are not shared across multiple service instances; use a persistent shared limiter and a stronger, multi-frame liveness design for deployment.
- Face enrollment and verification frames are processed without being saved by those flows. Recognition history can save its analyzed source image in the private `recognition-images` Storage bucket. The checked-in `backend/supabase/setup.sql` creates that bucket and the `recognition_history.image_path` column with owner-only access. Face vectors are biometric data; `face_profiles` has RLS enabled and no browser access policies. Do not return vectors or log them.
- Existing directory rows without `auth_user_id` remain directory-only. A person must register through Supabase Auth to receive a login role.
