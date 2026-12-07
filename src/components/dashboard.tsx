"use client";

import { Database, Plus } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AppRole, AppTab, TaskInput, TaskRow, ToastMessage, UserInput, UserRow } from "@/types";
import { createClient, hasSupabaseConfig } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import AuthScreen from "@/components/auth-screen";
import DashboardShell from "@/components/dashboard-shell";
import FaceEnrollment from "@/components/face-enrollment";
import FaceRecognization from "@/components/face_recognization";
import OverviewPage from "@/components/overview-page";
import { AuthLoadingSkeleton, WorkspaceLoadingSkeleton } from "@/components/loading-skeletons";
import { PrimaryButton, Toast } from "@/components/ui";
import CreateTaskDialog from "@/components/tasks/create-task";
import DeleteTaskDialog from "@/components/tasks/delete-task";
import TaskList from "@/components/tasks/task-list";
import UpdateTaskDialog from "@/components/tasks/update-task";
import CreateUserDialog from "@/components/users/create-user";
import DeleteUserDialog from "@/components/users/delete-user";
import UpdateUserDialog from "@/components/users/update-user";
import UserList from "@/components/users/user-list";
import { workspaceTabFromPath, workspaceTabPaths } from "@/lib/workspace-routes";

type ActiveDialog =
  | { kind: "create-task" }
  | { kind: "update-task"; task: TaskRow }
  | { kind: "delete-task"; task: TaskRow }
  | { kind: "create-user" }
  | { kind: "update-user"; user: UserRow }
  | { kind: "delete-user"; user: UserRow }
  | null;

const userSelect = "id,auth_user_id,name,email,role,face_enrolled_at,created_at";
const taskSelect = "id,user_id,title,description,status,created_at";

export default function Dashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const activeTab = workspaceTabFromPath(pathname);
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!hasSupabaseConfig);
  const [role, setRole] = useState<AppRole>("user");
  const [faceEnrolledAt, setFaceEnrolledAt] = useState<string | null>(null);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<ActiveDialog>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((kind: ToastMessage["kind"], message: string) => {
    setToast({ kind, message });
  }, []);

  const loadData = useCallback(async (authUserId: string) => {
    const supabase = supabaseRef.current;
    if (!supabase) return;

    setLoadingData(true);
    setDataError("");
    const [tasksResult, usersResult] = await Promise.all([
      supabase.from("tasks").select(taskSelect).order("created_at", { ascending: false }),
      supabase.from("users").select(userSelect).order("created_at", { ascending: false }),
    ]);

    if (tasksResult.error || usersResult.error) {
      setDataError(tasksResult.error?.message || usersResult.error?.message || "Could not load workspace data.");
    }
    const nextTasks = (tasksResult.data ?? []) as TaskRow[];
    const nextUsers = (usersResult.data ?? []) as UserRow[];
    const profile = nextUsers.find((user) => user.auth_user_id === authUserId);
    setTasks(nextTasks);
    setUsers(nextUsers);
    const nextRole = profile?.role ?? "user";
    setRole(nextRole);
    setFaceEnrolledAt(profile?.face_enrolled_at ?? null);
    const currentPath = pathnameRef.current;
    if (currentPath === "/identityregistry" && nextRole !== "admin") {
      router.replace("/home");
    } else if (!profile?.face_enrolled_at && currentPath !== "/faceenrollment") {
      router.replace("/faceenrollment");
    }
    setLoadingData(false);
  }, [router]);

  useEffect(() => {
    if (!hasSupabaseConfig) return;
    const supabase = createClient();
    supabaseRef.current = supabase;
    let mounted = true;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) notify("error", error.message);
      setSession(data.session);
      setAuthReady(true);
      if (data.session) void loadData(data.session.user.id);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "SIGNED_IN" && nextSession) {
        setLoadingData(true);
        window.setTimeout(() => { if (mounted) void loadData(nextSession.user.id); }, 0);
      }
      if (event === "SIGNED_OUT") {
        setTasks([]);
        setUsers([]);
        setRole("user");
        setFaceEnrolledAt(null);
        setDataError("");
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadData, notify]);

  useEffect(() => {
    if (pathname !== "/tasks" || !tasks.length) return;
    const pendingTaskId = window.sessionStorage.getItem("deepfaces.openTaskId");
    if (!pendingTaskId) return;
    const task = tasks.find((row) => String(row.id) === pendingTaskId);
    window.sessionStorage.removeItem("deepfaces.openTaskId");
    if (task) setDialog({ kind: "update-task", task });
  }, [pathname, tasks]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function createTask(input: TaskInput) {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    if (!input.title || input.title.length > 200 || !Number.isInteger(input.user_id)) {
      notify("error", "Enter a task title and choose a user.");
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.from("tasks").insert(input).select(taskSelect).single();
      if (error) throw error;
      setTasks((current) => [data as TaskRow, ...current]);
      setDialog(null);
      notify("success", "Task created.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function updateTask(task: TaskRow, input: TaskInput) {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    if (!input.title || input.title.length > 200 || !Number.isInteger(input.user_id)) {
      notify("error", "Enter a task title and choose a user.");
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.from("tasks").update(input).eq("id", task.id).select(taskSelect).single();
      if (error) throw error;
      setTasks((current) => current.map((row) => row.id === data.id ? data as TaskRow : row));
      setDialog(null);
      notify("success", "Task updated.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function deleteTask(task: TaskRow) {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("tasks").delete().eq("id", task.id);
      if (error) throw error;
      setTasks((current) => current.filter((row) => row.id !== task.id));
      setDialog(null);
      notify("success", "Task deleted.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function createUser(input: UserInput) {
    const supabase = supabaseRef.current;
    if (!supabase || role !== "admin") return;
    if (!input.name || input.name.length > 100 || !input.email || input.email.length > 150) {
      notify("error", "Enter a name and a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.from("users").insert({ name: input.name, email: input.email })
        .select(userSelect).single();
      if (error) throw error;
      setUsers((current) => [data as UserRow, ...current]);
      setDialog(null);
      notify("success", "Directory identity added.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function updateUser(user: UserRow, input: UserInput) {
    const supabase = supabaseRef.current;
    if (!supabase || role !== "admin") return;
    if (!input.name || input.name.length > 100) {
      notify("error", "Enter a valid name.");
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.from("users").update({ name: input.name }).eq("id", user.id)
        .select(userSelect).single();
      if (error) throw error;
      setUsers((current) => current.map((row) => row.id === data.id ? data as UserRow : row));
      setDialog(null);
      notify("success", "Identity updated.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function deleteUser(user: UserRow) {
    const supabase = supabaseRef.current;
    if (!supabase || role !== "admin") return;
    setBusy(true);
    try {
      if (user.auth_user_id) {
        const response = await fetch(`/api/admin/users/${user.auth_user_id}`, { method: "DELETE" });
        const result = await response.json().catch(() => ({})) as { error?: string };
        if (!response.ok) throw new Error(result.error || "Could not delete the account.");
      } else {
        const { error } = await supabase.from("users").delete().eq("id", user.id);
        if (error) throw error;
      }
      setUsers((current) => current.filter((row) => row.id !== user.id));
      setTasks((current) => current.filter((row) => row.user_id !== user.id));
      setDialog(null);
      notify("success", user.auth_user_id ? "Account, face profile, and assigned tasks deleted." : "Directory identity and assigned tasks deleted.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function setUserRole(user: UserRow, newRole: AppRole) {
    const supabase = supabaseRef.current;
    if (!supabase || role !== "admin" || !user.auth_user_id || user.role === newRole) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("set_user_role", { target_user_id: user.auth_user_id, new_role: newRole });
      if (error) throw error;
      setUsers((current) => current.map((row) => row.id === user.id ? { ...row, role: newRole } : row));
      notify("success", `${user.name} is now ${newRole === "admin" ? "an admin" : "a user"}.`);
      if (user.auth_user_id === session?.user.id) {
        setRole(newRole);
        if (newRole !== "admin" && activeTab === "users") router.replace("/home");
        void loadData(session.user.id);
      }
    } catch (error) {
      notify("error", getErrorMessage(error));
      if (session) void loadData(session.user.id);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) notify("error", error.message);
    else router.replace("/login");
  }

  function navigate(tab: AppTab) {
    if (tab === "users" && role !== "admin") return;
    const nextPath = workspaceTabPaths[tab];
    if (pathname === nextPath) return;
    router.push(nextPath);
  }

  function openTask(task: TaskRow) {
    if (pathname === "/tasks") {
      setDialog({ kind: "update-task", task });
      return;
    }
    window.sessionStorage.setItem("deepfaces.openTaskId", String(task.id));
    router.push(workspaceTabPaths.tasks);
  }

  if (!authReady) return <AuthLoadingSkeleton />;
  if (!session) return <AuthScreen initialMode="signin" />;

  const currentProfile = users.find((user) => user.auth_user_id === session.user.id);
  const displayName = currentProfile?.name || session.user.user_metadata?.name || session.user.email?.split("@")[0] || "there";
  const title = activeTab === "overview"
    ? (role === "admin" ? "Command center" : "My workspace")
    : activeTab === "tasks"
      ? (role === "admin" ? "Review queue" : "My tasks")
      : activeTab === "users"
        ? "Identity registry"
        : activeTab === "face"
          ? "Face enrollment"
          : activeTab === "search"
            ? "Recognition"
            : "Settings";
  const description = activeTab === "tasks"
    ? (role === "admin" ? "Track identity checks, follow-ups, and manual review work." : "View and update the tasks assigned to your account.")
    : activeTab === "users"
      ? "Manage identities and their access roles."
      : activeTab === "face"
        ? "Set up or replace the face profile linked to your account."
        : "";

  return (
    <DashboardShell activeTab={activeTab} role={role} displayName={displayName} email={session.user.email || ""} taskCount={tasks.length} pendingReviewCount={tasks.filter((task) => (task.status || "pending") === "pending").length} onNavigate={navigate} onSignOut={signOut}>
      <main className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8">
        {activeTab !== "overview" && <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-700">Workspace / {role === "admin" ? "Administration" : "Personal"}</p><h2 className="mt-1 text-[26px] font-semibold tracking-[-0.035em] text-slate-900">{title}</h2><p className="mt-1.5 text-sm text-slate-500">{description}</p></div>
          <div className="flex items-center gap-2">
            {activeTab === "tasks" && <PrimaryButton onClick={() => setDialog({ kind: "create-task" })}><Plus size={16} /> New task</PrimaryButton>}
            {activeTab === "users" && role === "admin" && <PrimaryButton onClick={() => setDialog({ kind: "create-user" })}><Plus size={16} /> Add identity</PrimaryButton>}
          </div>
        </div>}

        {dataError && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><div className="flex items-center gap-2"><Database size={17} /><span>{dataError}</span></div><button type="button" onClick={() => void loadData(session.user.id)} className="font-semibold underline underline-offset-2">Retry</button></div>}

        {loadingData && !tasks.length && !users.length ? <WorkspaceLoadingSkeleton activeTab={activeTab} /> : (
          <>
            {activeTab === "overview" && <OverviewPage tasks={tasks} users={users} loading={loadingData} isAdmin={role === "admin"} faceEnrolled={Boolean(faceEnrolledAt)} onCreateTask={() => setDialog({ kind: "create-task" })} onCreateUser={() => setDialog({ kind: "create-user" })} onOpenTask={openTask} onNavigateTasks={() => navigate("tasks")} onNavigateUsers={() => navigate("users")} onNavigateFace={() => navigate("face")} />}
            {activeTab === "tasks" && <TaskList tasks={tasks} users={users} loading={loadingData} onCreate={() => setDialog({ kind: "create-task" })} onUpdate={(task) => setDialog({ kind: "update-task", task })} onDelete={(task) => setDialog({ kind: "delete-task", task })} />}
            {activeTab === "users" && role === "admin" && <UserList users={users} tasks={tasks} loading={loadingData} onCreate={() => setDialog({ kind: "create-user" })} onUpdate={(user) => setDialog({ kind: "update-user", user })} onDelete={(user) => setDialog({ kind: "delete-user", user })} onSetRole={(user, nextRole) => void setUserRole(user, nextRole)} />}
            {activeTab === "face" && <FaceEnrollment enrolledAt={faceEnrolledAt} onEnrolled={(createdAt) => {
              setFaceEnrolledAt(createdAt);
              setUsers((current) => current.map((user) => user.auth_user_id === session.user.id ? { ...user, face_enrolled_at: createdAt } : user));
            }} />}
            {activeTab === "search" && <FaceRecognization />}
          </>
        )}
      </main>

      {dialog?.kind === "create-task" && <CreateTaskDialog users={users} busy={busy} onClose={() => setDialog(null)} onCreate={createTask} onAddUser={() => role === "admin" && setDialog({ kind: "create-user" })} />}
      {dialog?.kind === "update-task" && <UpdateTaskDialog task={dialog.task} users={users} busy={busy} onClose={() => setDialog(null)} onUpdate={(input) => updateTask(dialog.task, input)} onAddUser={() => role === "admin" && setDialog({ kind: "create-user" })} />}
      {dialog?.kind === "delete-task" && <DeleteTaskDialog task={dialog.task} busy={busy} onClose={() => setDialog(null)} onConfirm={() => void deleteTask(dialog.task)} />}
      {dialog?.kind === "create-user" && role === "admin" && <CreateUserDialog busy={busy} onClose={() => setDialog(null)} onCreate={createUser} />}
      {dialog?.kind === "update-user" && role === "admin" && <UpdateUserDialog user={dialog.user} busy={busy} onClose={() => setDialog(null)} onUpdate={(input) => updateUser(dialog.user, input)} />}
      {dialog?.kind === "delete-user" && role === "admin" && <DeleteUserDialog user={dialog.user} busy={busy} onClose={() => setDialog(null)} onConfirm={() => void deleteUser(dialog.user)} />}
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </DashboardShell>
  );
}
