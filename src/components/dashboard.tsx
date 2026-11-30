"use client";

import { Database, LoaderCircle, Plus } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AppTab, TaskInput, TaskRow, ToastMessage, UserInput, UserRow } from "@/types";
import { createClient, hasSupabaseConfig } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import AuthScreen from "@/components/auth-screen";
import DashboardShell from "@/components/dashboard-shell";
import OverviewPage from "@/components/overview-page";
import { PrimaryButton, Toast } from "@/components/ui";
import CreateTaskDialog from "@/components/tasks/create-task";
import DeleteTaskDialog from "@/components/tasks/delete-task";
import TaskList from "@/components/tasks/task-list";
import UpdateTaskDialog from "@/components/tasks/update-task";
import CreateUserDialog from "@/components/users/create-user";
import DeleteUserDialog from "@/components/users/delete-user";
import UpdateUserDialog from "@/components/users/update-user";
import UserList from "@/components/users/user-list";

type ActiveDialog =
  | { kind: "create-task" }
  | { kind: "update-task"; task: TaskRow }
  | { kind: "delete-task"; task: TaskRow }
  | { kind: "create-user" }
  | { kind: "update-user"; user: UserRow }
  | { kind: "delete-user"; user: UserRow }
  | null;

export default function Dashboard() {
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!hasSupabaseConfig);
  const [activeTab, setActiveTab] = useState<AppTab>("overview");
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

  const loadData = useCallback(async () => {
    const supabase = supabaseRef.current;
    if (!supabase) return;

    setLoadingData(true);
    setDataError("");
    const [tasksResult, usersResult] = await Promise.all([
      supabase.from("tasks").select("id,user_id,title,description,status,created_at").order("created_at", { ascending: false }),
      supabase.from("users").select("id,name,email,created_at").order("created_at", { ascending: false }),
    ]);

    if (tasksResult.error || usersResult.error) {
      setDataError(tasksResult.error?.message || usersResult.error?.message || "Could not load workspace data.");
    }
    setTasks(tasksResult.data ?? []);
    setUsers(usersResult.data ?? []);
    setLoadingData(false);
  }, []);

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
      if (data.session) void loadData();
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "SIGNED_IN") window.setTimeout(() => { if (mounted) void loadData(); }, 0);
      if (event === "SIGNED_OUT") {
        setTasks([]);
        setUsers([]);
        setDataError("");
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadData, notify]);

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
      const { data, error } = await supabase.from("tasks").insert(input).select("id,user_id,title,description,status,created_at").single();
      if (error) throw error;
      setTasks((current) => [data, ...current]);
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
      const { data, error } = await supabase.from("tasks").update(input).eq("id", task.id).select("id,user_id,title,description,status,created_at").single();
      if (error) throw error;
      setTasks((current) => current.map((row) => row.id === data.id ? data : row));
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
    if (!supabase) return;
    if (!input.name || input.name.length > 100 || !input.email || input.email.length > 150) {
      notify("error", "Enter a name and a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.from("users").insert(input).select("id,name,email,created_at").single();
      if (error) throw error;
      setUsers((current) => [data, ...current]);
      setDialog(null);
      notify("success", "User added.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function updateUser(user: UserRow, input: UserInput) {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    if (!input.name || input.name.length > 100 || !input.email || input.email.length > 150) {
      notify("error", "Enter a name and a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.from("users").update(input).eq("id", user.id).select("id,name,email,created_at").single();
      if (error) throw error;
      setUsers((current) => current.map((row) => row.id === data.id ? data : row));
      setDialog(null);
      notify("success", "User updated.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function deleteUser(user: UserRow) {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("users").delete().eq("id", user.id);
      if (error) throw error;
      setUsers((current) => current.filter((row) => row.id !== user.id));
      setTasks((current) => current.filter((row) => row.user_id !== user.id));
      setDialog(null);
      notify("success", "User and their tasks deleted.");
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) notify("error", error.message);
  }

  function navigate(tab: AppTab) {
    setActiveTab(tab);
  }

  if (!authReady) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb]"><div className="flex items-center gap-3 text-sm font-medium text-slate-500"><LoaderCircle size={19} className="animate-spin text-violet-600" />Preparing your workspace…</div></div>;
  }

  if (!session) return <AuthScreen />;

  const displayName = session.user.user_metadata?.name || session.user.email?.split("@")[0] || "there";
  const title = activeTab === "overview" ? "Your workspace at a glance" : activeTab === "tasks" ? "Tasks" : "Users";
  const description = activeTab === "overview" ? "Here’s what’s happening in your workspace." : activeTab === "tasks" ? "Plan, assign, and track work across your team." : "Manage the people in your workspace.";

  function openTask(task: TaskRow) {
    setActiveTab("tasks");
    setDialog({ kind: "update-task", task });
  }

  return (
    <DashboardShell activeTab={activeTab} displayName={displayName} email={session.user.email || ""} taskCount={tasks.length} onNavigate={navigate} onSignOut={signOut} onCreateTask={() => setDialog({ kind: "create-task" })}>
      <main className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-semibold capitalize text-violet-700">{activeTab === "overview" ? `Hello, ${displayName}` : "Manage your workspace"}</p><h2 className="mt-1 text-[26px] font-semibold tracking-[-0.035em] text-slate-900">{title}</h2><p className="mt-1.5 text-sm text-slate-500">{description}</p></div>
          <div className="flex items-center gap-2">
            {activeTab === "tasks" && <PrimaryButton onClick={() => setDialog({ kind: "create-task" })}><Plus size={16} /> New task</PrimaryButton>}
            {activeTab === "users" && <PrimaryButton onClick={() => setDialog({ kind: "create-user" })}><Plus size={16} /> Add user</PrimaryButton>}
            {activeTab === "overview" && <PrimaryButton onClick={() => setDialog({ kind: "create-task" })}><Plus size={16} /> Create task</PrimaryButton>}
          </div>
        </div>

        {dataError && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><div className="flex items-center gap-2"><Database size={17} /><span>{dataError}</span></div><button type="button" onClick={() => void loadData()} className="font-semibold underline underline-offset-2">Retry</button></div>}

        {loadingData && !tasks.length && !users.length ? <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-slate-200 bg-white"><div className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin text-violet-600" />Loading workspace data…</div></div> : (
          <>
            {activeTab === "overview" && <OverviewPage tasks={tasks} users={users} onCreateTask={() => setDialog({ kind: "create-task" })} onOpenTask={openTask} onNavigateUsers={() => navigate("users")} />}
            {activeTab === "tasks" && <TaskList tasks={tasks} users={users} loading={loadingData} onCreate={() => setDialog({ kind: "create-task" })} onUpdate={(task) => setDialog({ kind: "update-task", task })} onDelete={(task) => setDialog({ kind: "delete-task", task })} />}
            {activeTab === "users" && <UserList users={users} tasks={tasks} loading={loadingData} onCreate={() => setDialog({ kind: "create-user" })} onUpdate={(user) => setDialog({ kind: "update-user", user })} onDelete={(user) => setDialog({ kind: "delete-user", user })} />}
          </>
        )}
      </main>

      {dialog?.kind === "create-task" && <CreateTaskDialog users={users} busy={busy} onClose={() => setDialog(null)} onCreate={createTask} onAddUser={() => setDialog({ kind: "create-user" })} />}
      {dialog?.kind === "update-task" && <UpdateTaskDialog task={dialog.task} users={users} busy={busy} onClose={() => setDialog(null)} onUpdate={(input) => updateTask(dialog.task, input)} onAddUser={() => setDialog({ kind: "create-user" })} />}
      {dialog?.kind === "delete-task" && <DeleteTaskDialog task={dialog.task} busy={busy} onClose={() => setDialog(null)} onConfirm={() => void deleteTask(dialog.task)} />}
      {dialog?.kind === "create-user" && <CreateUserDialog busy={busy} onClose={() => setDialog(null)} onCreate={createUser} />}
      {dialog?.kind === "update-user" && <UpdateUserDialog user={dialog.user} busy={busy} onClose={() => setDialog(null)} onUpdate={(input) => updateUser(dialog.user, input)} />}
      {dialog?.kind === "delete-user" && <DeleteUserDialog user={dialog.user} busy={busy} onClose={() => setDialog(null)} onConfirm={() => void deleteUser(dialog.user)} />}
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </DashboardShell>
  );
}
