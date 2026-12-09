"use client";

import { Database } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { subDays } from "date-fns";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AppRole, AppTab, NotificationCategory, NotificationRow, ToastMessage, UserInput, UserRow } from "@/types";
import { createClient, hasSupabaseConfig } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import AuthScreen from "@/components/auth-screen";
import DashboardShell from "@/components/dashboard-shell";
import FaceEnrollment from "@/components/face-enrollment";
import FaceRecognization from "@/components/face_recognization";
import OverviewPage from "@/components/overview-page";
import { AuthLoadingSkeleton, WorkspaceLoadingSkeleton } from "@/components/loading-skeletons";
import { Toast } from "@/components/ui";
import CreateUserDialog from "@/components/users/create-user";
import DeleteUserDialog from "@/components/users/delete-user";
import UpdateUserDialog from "@/components/users/update-user";
import UserList from "@/components/users/user-list";
import { workspaceTabFromPath, workspaceTabPaths } from "@/lib/workspace-routes";
import { clearLoginType, ensureLoginExpiry, readLoginExpiry, readLoginType, saveLoginType, startLoginExpiry } from "@/lib/login-type";
import { WorkspacePageProvider } from "@/components/workspace-page-context";

type ActiveDialog =
  | { kind: "create-user" }
  | { kind: "update-user"; user: UserRow }
  | { kind: "delete-user"; user: UserRow }
  | null;

const userSelect = "id,auth_user_id,name,email,role,face_enrolled_at,created_at";
const notificationSelect = "id,user_id,category,event_type,title,message,href,read_at,created_at";

export default function Dashboard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const activeTab = workspaceTabFromPath(pathname);
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<AppRole>("user");
  const [bootRole, setBootRole] = useState<AppRole>("user");
  const [faceEnrolledAt, setFaceEnrolledAt] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");
  const [busy, setBusy] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [dialog, setDialog] = useState<ActiveDialog>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((kind: ToastMessage["kind"], message: string) => {
    setToast({ kind, message });
  }, []);

  const writeNotification = useCallback(async (
    userId: string,
    category: NotificationCategory,
    eventType: string,
    title: string,
    message: string,
    href: string | null = null,
  ) => {
    const supabase = supabaseRef.current;
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.from("notifications").insert({
        user_id: userId,
        category,
        event_type: eventType,
        title,
        message,
        href,
      }).select(notificationSelect).single();
      if (error) {
        notify("error", `Could not save notification: ${error.message}`);
        return null;
      }
      const created = data as NotificationRow;
      setNotifications((current) => [created, ...current]);
      return created;
    } catch (error) {
      notify("error", `Could not save notification: ${getErrorMessage(error)}`);
      return null;
    }
  }, [notify]);

  const loadData = useCallback(async (authUserId: string) => {
    const supabase = supabaseRef.current;
    if (!supabase) return;

    setLoadingData(true);
    setDataError("");
    const expirationCutoff = subDays(new Date(), 15).toISOString();
    const { error: cleanupError } = await supabase
      .from("notifications")
      .delete()
      .lt("created_at", expirationCutoff);
    if (cleanupError) console.warn("Could not clean expired notifications:", cleanupError.message);
    const [usersResult, notificationResult] = await Promise.all([
      supabase.from("users").select(userSelect).order("created_at", { ascending: false }),
      supabase.from("notifications").select(notificationSelect).gte("created_at", expirationCutoff).order("created_at", { ascending: false }).limit(200),
    ]);

    if (usersResult.error || notificationResult.error) {
      setDataError(usersResult.error?.message || notificationResult.error?.message || "Could not load workspace data.");
    }
    const nextUsers = (usersResult.data ?? []) as UserRow[];
    const nextNotifications = (notificationResult.data ?? []) as NotificationRow[];
    const profile = nextUsers.find((user) => user.auth_user_id === authUserId);
    setUsers(nextUsers);
    setNotifications(nextNotifications);
    const nextRole = profile?.role ?? "user";
    setRole(nextRole);
    saveLoginType(nextRole);
    setFaceEnrolledAt(profile?.face_enrolled_at ?? null);
    const currentPath = pathnameRef.current;
    if (currentPath === "/identityregistry" && nextRole !== "admin") {
      router.replace("/home");
    } else if (!profile?.face_enrolled_at && currentPath !== "/faceenrollment") {
      router.replace("/faceenrollment");
    } else if (currentPath === "/setting" && nextRole !== "admin") {
      router.replace("/home");
    }
    setLoadingData(false);
  }, [router]);

  useEffect(() => {
    if (!hasSupabaseConfig) {
      setAuthReady(true);
      return;
    }
    const supabase = createClient();
    supabaseRef.current = supabase;
    let mounted = true;
    let expiryTimer: number | null = null;
    let expiring = false;

    function expireSession() {
      if (expiring) return;
      expiring = true;
      void supabase.auth.signOut().finally(() => {
        if (!mounted) return;
        setSession(null);
        setAuthReady(true);
        router.replace("/login");
      });
    }

    function scheduleLoginExpiry(expiresAt: Date) {
      if (expiryTimer !== null) window.clearTimeout(expiryTimer);
      expiryTimer = window.setTimeout(expireSession, Math.max(0, expiresAt.getTime() - Date.now()));
    }

    function checkExpiryWhenPageResumes() {
      const expiresAt = readLoginExpiry();
      if (expiresAt && expiresAt.getTime() <= Date.now()) expireSession();
    }

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) notify("error", error.message);
      if (data.session) {
        const expiresAt = ensureLoginExpiry();
        if (expiresAt.getTime() <= Date.now()) {
          scheduleLoginExpiry(expiresAt);
          return;
        }
        scheduleLoginExpiry(expiresAt);
      }
      setSession(data.session);
      setAuthReady(true);
      if (data.session) void loadData(data.session.user.id);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "SIGNED_IN" && nextSession) {
        scheduleLoginExpiry(startLoginExpiry());
        setLoadingData(true);
        window.setTimeout(() => { if (mounted) void loadData(nextSession.user.id); }, 0);
      }
      if (event === "SIGNED_OUT") {
        if (expiryTimer !== null) window.clearTimeout(expiryTimer);
        expiryTimer = null;
        clearLoginType();
        setNotifications([]);
        setUsers([]);
        setRole("user");
        setFaceEnrolledAt(null);
        setDataError("");
      }
    });
    document.addEventListener("visibilitychange", checkExpiryWhenPageResumes);

    return () => {
      mounted = false;
      if (expiryTimer !== null) window.clearTimeout(expiryTimer);
      document.removeEventListener("visibilitychange", checkExpiryWhenPageResumes);
      authListener.subscription.unsubscribe();
    };
  }, [loadData, notify, router, writeNotification]);

  useEffect(() => {
    setBootRole(readLoginType());
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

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
      if (session) void writeNotification(session.user.id, "workspace", "identity_created", "Identity added", `${input.name} was added to the identity registry.`, "/identityregistry");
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
      if (session) void writeNotification(session.user.id, "workspace", "identity_updated", "Identity updated", `${data.name} was updated in the identity registry.`, "/identityregistry");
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
      setDialog(null);
      notify("success", user.auth_user_id ? "Account, face profile, and linked identity data deleted." : "Directory identity deleted.");
      if (session) void writeNotification(session.user.id, "workspace", "identity_deleted", "Identity removed", `${user.name} was removed from the identity registry.`, "/identityregistry");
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
      if (session) void writeNotification(session.user.id, "workspace", "access_role_changed", "Access role changed", `${user.name}'s role was changed to ${newRole}.`, "/identityregistry");
      if (user.auth_user_id === session?.user.id) {
        setRole(newRole);
        if (newRole !== "admin" && (activeTab === "users" || activeTab === "setting")) router.replace("/home");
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
    if (session) await writeNotification(session.user.id, "security", "sign_out", "Signed out", "Your DeepFaces session was signed out.", "/login");
    const { error } = await supabase.auth.signOut();
    if (error) notify("error", error.message);
    else router.replace("/login");
  }

  async function saveProfile(name: string, avatar: File | null): Promise<boolean> {
    const supabase = supabaseRef.current;
    if (!supabase || !session) return false;
    const normalizedName = name.trim();
    if (!normalizedName || normalizedName.length > 100) {
      notify("error", "Enter a display name with no more than 100 characters.");
      return false;
    }
    if (avatar && (avatar.type !== "image/jpeg" || avatar.size > 5 * 1024 * 1024)) {
      notify("error", "The cropped profile photo must be a JPEG smaller than 5 MB.");
      return false;
    }

    setProfileBusy(true);
    try {
      let nextAvatarUrl: string | null = null;
      if (avatar) {
        const filePath = `${session.user.id}/avatar`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, avatar, {
            cacheControl: "3600",
            contentType: avatar.type,
            upsert: true,
          });
        if (uploadError) throw uploadError;
        const { data: publicData } = supabase.storage.from("avatars").getPublicUrl(uploadData.path);
        nextAvatarUrl = `${publicData.publicUrl}?v=${Date.now()}`;
      }

      const { data: updatedProfile, error: profileError } = await supabase
        .from("users")
        .update({ name: normalizedName })
        .eq("auth_user_id", session.user.id)
        .select(userSelect)
        .single();
      if (profileError) throw profileError;

      const updatedMetadata: Record<string, string> = { name: normalizedName };
      if (nextAvatarUrl) updatedMetadata.avatar_url = nextAvatarUrl;
      const { data: authData, error: authError } = await supabase.auth.updateUser({ data: updatedMetadata });
      if (authError) throw authError;

      setUsers((current) => current.map((user) => user.auth_user_id === session.user.id ? updatedProfile as UserRow : user));
      if (authData.user) {
        setSession((current) => current ? { ...current, user: authData.user } : current);
      }
      notify("success", avatar ? "Profile changes and cropped picture saved." : "Profile changes saved.");
      void writeNotification(session.user.id, "security", "profile_updated", "Profile updated", "Your username or profile picture was changed.", "/setting");
      return true;
    } catch (error) {
      const message = getErrorMessage(error);
      notify("error", message.toLowerCase().includes("bucket not found")
        ? 'The "avatars" storage bucket is missing. Create it in Supabase Storage, then try again.'
        : message);
      return false;
    } finally {
      setProfileBusy(false);
    }
  }

  function navigate(tab: AppTab) {
    if (role !== "admin" && (tab === "users" || tab === "setting")) return;
    const nextPath = workspaceTabPaths[tab];
    if (pathname === nextPath) return;
    router.push(nextPath);
  }

  async function markNotificationRead(notificationId: string) {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from("notifications").update({ read_at: readAt }).eq("id", notificationId);
    if (error) {
      notify("error", getErrorMessage(error));
      return;
    }
    setNotifications((current) => current.map((row) => row.id === notificationId ? { ...row, read_at: readAt } : row));
  }

  async function markAllNotificationsRead() {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    const readAt = new Date().toISOString();
    let updateQuery = supabase.from("notifications").update({ read_at: readAt }).is("read_at", null);
    if (role !== "admin") updateQuery = updateQuery.eq("category", "security");
    const { error } = await updateQuery;
    if (error) {
      notify("error", getErrorMessage(error));
      return;
    }
    setNotifications((current) => current.map((row) => row.read_at ? row : { ...row, read_at: readAt }));
  }

  async function deleteNotification(notificationId: string): Promise<boolean> {
    const supabase = supabaseRef.current;
    if (!supabase) return false;
    try {
      const { error } = await supabase.from("notifications").delete().eq("id", notificationId);
      if (error) throw error;
      setNotifications((current) => current.filter((row) => row.id !== notificationId));
      return true;
    } catch (error) {
      notify("error", getErrorMessage(error));
      return false;
    }
  }

  if (!authReady) {
    const isWorkspaceRoute = Object.values(workspaceTabPaths).includes(pathname ?? "");
    if (!isWorkspaceRoute) return <AuthLoadingSkeleton />;

    return (
      <DashboardShell
        activeTab={activeTab}
        booting
        role={bootRole}
        displayName="Restoring your session…"
        email=""
        avatarUrl={null}
        profileBusy={false}
        unreadNotificationCount={0}
        notifications={[]}
        loadingNotifications
        onNavigate={() => {}}
        onSaveProfile={async () => false}
        onSignOut={() => {}}
      >
        <main className={activeTab === "notifications" ? "min-h-[calc(100vh-76px)] w-full px-3 py-3 sm:px-5 sm:py-5" : "mx-auto w-full max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8"}>
          <WorkspaceLoadingSkeleton activeTab={activeTab} />
        </main>
      </DashboardShell>
    );
  }
  if (!session) return <AuthScreen initialMode="signin" />;

  const currentProfile = users.find((user) => user.auth_user_id === session.user.id);
  const displayName = currentProfile?.name || session.user.user_metadata?.name || session.user.email?.split("@")[0] || "there";
  const visibleNotifications = role === "admin" ? notifications : notifications.filter((notification) => notification.category === "security");
  return (
    <WorkspacePageProvider value={{
      notifications,
      loading: loadingData,
      role,
      onMarkRead: (id) => void markNotificationRead(id),
      onMarkAllRead: () => void markAllNotificationsRead(),
      onDelete: deleteNotification,
    }}>
    <DashboardShell activeTab={activeTab} role={role} displayName={displayName} email={session.user.email || ""} avatarUrl={typeof session.user.user_metadata?.avatar_url === "string" ? session.user.user_metadata.avatar_url : null} profileBusy={profileBusy} unreadNotificationCount={visibleNotifications.filter((notification) => !notification.read_at).length} notifications={visibleNotifications} loadingNotifications={loadingData} onNavigate={navigate} onSaveProfile={saveProfile} onSignOut={signOut}>
      <main className={activeTab === "notifications" ? "min-h-[calc(100vh-76px)] w-full px-3 py-3 sm:px-5 sm:py-5" : "mx-auto w-full max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8"}>
        {dataError && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><div className="flex items-center gap-2"><Database size={17} /><span>{dataError}</span></div><button type="button" onClick={() => void loadData(session.user.id)} className="font-semibold underline underline-offset-2">Retry</button></div>}

        {loadingData && (activeTab === "overview" || activeTab === "notifications" || activeTab === "users") ? <WorkspaceLoadingSkeleton activeTab={activeTab} /> : (
          <>
            {activeTab === "overview" && <OverviewPage notifications={visibleNotifications} users={users} loading={loadingData} isAdmin={role === "admin"} faceEnrolled={Boolean(faceEnrolledAt)} onCreateUser={() => setDialog({ kind: "create-user" })} onNavigateNotifications={() => navigate("notifications")} onNavigateUsers={() => navigate("users")} onNavigateFace={() => navigate("face")} />}
            {activeTab === "users" && role === "admin" && <UserList users={users} loading={loadingData} onCreate={() => setDialog({ kind: "create-user" })} onUpdate={(user) => setDialog({ kind: "update-user", user })} onDelete={(user) => setDialog({ kind: "delete-user", user })} onSetRole={(user, nextRole) => void setUserRole(user, nextRole)} />}
            {(activeTab === "notifications" || activeTab === "about" || activeTab === "setting") && children}
            {activeTab === "face" && <FaceEnrollment enrolledAt={faceEnrolledAt} onEnrolled={(createdAt) => {
              const wasEnrolled = Boolean(faceEnrolledAt);
              setFaceEnrolledAt(createdAt);
              setUsers((current) => current.map((user) => user.auth_user_id === session.user.id ? { ...user, face_enrolled_at: createdAt } : user));
              void writeNotification(session.user.id, "security", wasEnrolled ? "face_profile_replaced" : "face_profile_enrolled", wasEnrolled ? "Face profile replaced" : "Face profile enrolled", wasEnrolled ? "Your saved face profile was replaced." : "A face profile was enrolled on your account.", "/faceenrollment");
            }} />}
            {activeTab === "search" && <FaceRecognization />}
          </>
        )}
      </main>

      {dialog?.kind === "create-user" && role === "admin" && <CreateUserDialog busy={busy} onClose={() => setDialog(null)} onCreate={createUser} />}
      {dialog?.kind === "update-user" && role === "admin" && <UpdateUserDialog user={dialog.user} busy={busy} onClose={() => setDialog(null)} onUpdate={(input) => updateUser(dialog.user, input)} />}
      {dialog?.kind === "delete-user" && role === "admin" && <DeleteUserDialog user={dialog.user} busy={busy} onClose={() => setDialog(null)} onConfirm={() => void deleteUser(dialog.user)} />}
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </DashboardShell>
    </WorkspacePageProvider>
  );
}
