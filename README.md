# Ai_Facial_Attribute_Analysis

## DeepFaces CRUD Dashboard

A small Next.js, TypeScript, and Tailwind CSS app for signing in with Supabase Auth and managing the `public.users` and `public.tasks` tables.

## 1. Set up Supabase

1. Create a Supabase project.
2. Open **SQL Editor**, paste in [`supabase/setup.sql`](./supabase/setup.sql), and run it. The script creates your tables if needed, turns on row-level security, adds the policies and grants used by the app, and creates a matching `public.users` row for Auth accounts.
3. In **Project Settings → API**, copy the Project URL and publishable key. The publishable key may also be labeled `anon` in older projects. Do not use a `service_role` or secret key in this app.
4. In **Authentication → Providers → Email**, enable email and password sign-in. For quick local testing, you can turn off email confirmations; otherwise, confirm the signup email before signing in.

The app has a sign-in and sign-up screen. Signing up creates a Supabase Auth account and, through the SQL trigger, a matching row in `public.users`. Adding a user from the dashboard creates a database row only; it does not create a password or an Auth account.

## 2. Configure and run the app

Copy `.env.example` to `.env.local` and fill in the values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
```

Then install and start the app:

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Create an account or sign in, then use the sidebar to open the overview, tasks, and users screens. Both tables support adding, editing, searching, and deleting records. Deleting a user also deletes their tasks because the foreign key uses `ON DELETE CASCADE`.

## Component structure

The dashboard separates the CRUD screens by feature:

```text
src/components/
  auth-screen.tsx              # Sign in and sign up
  dashboard.tsx                # Auth state, Supabase CRUD calls, and dialog routing
  dashboard-shell.tsx          # Sidebar, hamburger menu, and app header
  overview-page.tsx
  tasks/
    task-list.tsx              # Read, search, and filter tasks
    create-task.tsx            # Create task dialog
    update-task.tsx            # Update task dialog
    delete-task.tsx            # Delete task confirmation
    task-form-dialog.tsx       # Shared task form fields
  users/
    user-list.tsx              # Read and search users
    create-user.tsx            # Create user dialog
    update-user.tsx            # Update user dialog
    delete-user.tsx            # Delete user confirmation
    user-form-dialog.tsx       # Shared user form fields
  ui.tsx                       # Shared buttons, badges, avatars, and dialogs
```

Each feature component receives data and callbacks from `dashboard.tsx`; Supabase requests remain in the dashboard controller.

## Database and access notes

- The `users` and `tasks` column types, integer identity keys, and foreign-key behavior follow the schema in the project brief.
- RLS allows authenticated users to manage all rows in both tables. That is convenient for a shared CRUD practice dashboard; add role-based or per-user policies before using this access model for private production data.
- Task status values used by the UI are `pending`, `in_progress`, and `completed`.
