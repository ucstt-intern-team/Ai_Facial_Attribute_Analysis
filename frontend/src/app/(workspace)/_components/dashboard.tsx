
"use client";

import { Database } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { subDays } from "date-fns";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import type {
  AppRole,
  AppTab,
  NotificationCategory,
  NotificationRow,
  ToastMessage,
  UserInput,
  UserRow,
} from "@/types";

import { createClient, hasSupabaseConfig } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import AuthScreen from "@/components/auth/auth-screen";
import DashboardShell from "./dashboard-shell";
import {
  WorkspaceLoadingSkeleton,
} from "./loading-skeletons";
import { Toast } from "@/components/ui";
import CreateUserDialog from "./create-user";
import DeleteUserDialog from "./delete-user";
import UpdateUserDialog from "./update-user";
import { workspaceTabFromPath, workspaceTabPaths } from "@/lib/workspace-routes";
import {
  clearLoginType,
  ensureLoginExpiry,
  readLoginExpiry,
  saveLoginType,
  startLoginExpiry,
} from "@/lib/login-type";
import { WorkspacePageProvider } from "./workspace-page-context";
import ForegroundDeviceNotifications from "@/components/notifications/foreground-device-notifications";
import { dispatchDeviceNotification } from "@/lib/firebase/messaging";

type ActiveDialog =
  | { kind: "create-user" }
  | { kind: "update-user"; user: UserRow }
  | { kind: "delete-user"; user: UserRow }
  | null;

const userSelect =
  "id,auth_user_id,name,email,role,major,academic_year,roll_no,gender,face_enrolled_at,created_at";

const notificationSelect =
  "id,user_id,category,event_type,title,message,href,read_at,created_at";

const workspaceNotificationSelect =
  "id,event_type,title,message,href,created_by,created_at";

type WorkspaceNotificationRecord = {
  id: string;
  event_type: string;
  title: string;
  message: string;
  href: string | null;
  created_by: string | null;
  created_at: string;
};

export default function Dashboard({ children, initialRole }: { children: ReactNode; initialRole: AppRole | null }) {
  const router = useRouter();
  const pathname = usePathname();

  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const activeTab = workspaceTabFromPath(pathname);
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<AppRole>(initialRole ?? "student");
  const [roleResolved, setRoleResolved] = useState(initialRole !== null);
  const [faceEnrolledAt, setFaceEnrolledAt] = useState<string | null>(null);

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastUpdatedStudent, setLastUpdatedStudent] = useState<{ id: number; revision: number } | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);

  const [dialog, setDialog] = useState<ActiveDialog>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (kind: ToastMessage["kind"], message: string) => {
      setToast({ kind, message });
    },
    [],
  );

  // =========================================
  // 1. PERSONAL SECURITY NOTIFICATION
  // =========================================

  const writeNotification = useCallback(
    async (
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
        const { data, error } = await supabase
          .from("notifications")
          .insert({
            user_id: userId,
            category,
            event_type: eventType,
            title,
            message,
            href,
          })
          .select(notificationSelect)
          .single();

        if (error) throw error;

        const created = data as NotificationRow;
        const delivery = dispatchDeviceNotification(created.id).catch((pushError: unknown) => {
          console.error("Could not dispatch a security device notification:", pushError);
        });
        // Give the sign-out notification time to send without delaying sign-out indefinitely.
        if (eventType === "sign_out") {
          await Promise.race([delivery, new Promise<void>((resolve) => window.setTimeout(resolve, 2000))]);
        }

        setNotifications((current) => {
          const exists = current.some((item) => item.id === created.id);
          return exists ? current : [created, ...current];
        });

        return created;
      } catch (error) {
        notify(
          "error",
          `Could not save security notification: ${getErrorMessage(error)}`,
        );
        return null;
      }
    },
    [notify],
  );

  // =========================================
  // 2. SHARED WORKSPACE NOTIFICATION
  // =========================================

  const writeWorkspaceNotification = useCallback(
    async (
      eventType: string,
      title: string,
      message: string,
      href: string | null = null,
    ) => {
      const supabase = supabaseRef.current;

      if (!supabase || role !== "student_affairs") return null;

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("No authenticated user found.");

        const { data, error } = await supabase
          .from("workspace_notifications")
          .insert({
            event_type: eventType,
            title,
            message,
            href,
            created_by: user.id,
          })
          .select(workspaceNotificationSelect)
          .single();

        if (error) throw error;

        const item = data as WorkspaceNotificationRecord;
        void dispatchDeviceNotification(item.id, true).catch((pushError: unknown) => {
          console.error("Could not dispatch a workspace device notification:", pushError);
        });

        const created = {
          id: item.id,
          user_id: user.id,
          category: "workspace",
          event_type: item.event_type,
          title: item.title,
          message: item.message,
          href: item.href,
          read_at: null,
          created_at: item.created_at,
        } as NotificationRow;

        setNotifications((current) => {
          const exists = current.some((row) => row.id === created.id);
          return exists ? current : [created, ...current];
        });

        return created;
      } catch (error) {
        notify(
          "error",
          `Could not save workspace notification: ${getErrorMessage(error)}`,
        );
        return null;
      }
    },
    [notify, role],
  );

  // =========================================
  // 3. LOAD WORKSPACE NOTIFICATIONS
  // =========================================

  const loadWorkspaceNotifications = useCallback(
    async (authUserId: string, expirationCutoff: string) => {
      const supabase = supabaseRef.current;
      if (!supabase) return [];

      const [workspaceResult, readsResult] = await Promise.all([
        supabase
          .from("workspace_notifications")
          .select(workspaceNotificationSelect)
          .gte("created_at", expirationCutoff)
          .order("created_at", { ascending: false })
          .limit(200),

        supabase
          .from("workspace_notification_reads")
          .select("notification_id,read_at")
          .eq("user_id", authUserId),
      ]);

      if (workspaceResult.error) throw workspaceResult.error;
      if (readsResult.error) throw readsResult.error;

      const readMap = new Map(
        (readsResult.data ?? []).map((item) => [
          item.notification_id,
          item.read_at,
        ]),
      );

      const result = (workspaceResult.data ?? []).map((item) => ({
        id: item.id,
        user_id: authUserId,
        category: "workspace",
        event_type: item.event_type,
        title: item.title,
        message: item.message,
        href: item.href,
        read_at: readMap.get(item.id) ?? null,
        created_at: item.created_at,
      })) as NotificationRow[];

      return result;
    },
    [],
  );

  // =========================================
  // 4. LOAD DASHBOARD DATA
  // =========================================

  const loadData = useCallback(
    async (authUserId: string) => {
      const supabase = supabaseRef.current;
      if (!supabase) return;

      setLoadingData(true);
      setDataError("");

      try {
        const expirationCutoff = subDays(
          new Date(),
          15,
        ).toISOString();

        // Load users and current user's security alerts.
        // Do not delete shared records during dashboard loading.

        const [usersResult, notificationResult] = await Promise.all([
          supabase
            .from("users")
            .select(userSelect)
            .order("created_at", { ascending: false }),

          supabase
            .from("notifications")
            .select(notificationSelect)
            .eq("user_id", authUserId)
            .in("category", ["security", "notice"])
            .gte("created_at", expirationCutoff)
            .order("created_at", { ascending: false })
            .limit(200),
        ]);

        if (usersResult.error) throw usersResult.error;
        if (notificationResult.error) throw notificationResult.error;

        const nextUsers = (usersResult.data ?? []) as UserRow[];
        const personalNotifications =
          (notificationResult.data ?? []) as NotificationRow[];

        const profile = nextUsers.find(
          (user) => user.auth_user_id === authUserId,
        );

        const nextRole = profile?.role ?? "student";

        let workspaceNotifications: NotificationRow[] = [];

        // Only Student Affairs can load shared university notifications.

        if (nextRole === "student_affairs") {
          workspaceNotifications = await loadWorkspaceNotifications(
            authUserId,
            expirationCutoff,
          );
        }

        const combinedNotifications = [
          ...personalNotifications,
          ...workspaceNotifications,
        ].sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime(),
        );

        setUsers(nextUsers);
        setNotifications(combinedNotifications);

        setRole(nextRole);
        saveLoginType(nextRole);

        setFaceEnrolledAt(profile?.face_enrolled_at ?? null);

        const currentPath = pathnameRef.current;

        if (
          nextRole !== "student_affairs" &&
          (currentPath === "/identityregistry" || currentPath === "/setting")
        ) {
          router.replace("/home");
        }
      } catch (error) {
        const message = getErrorMessage(error);
        setDataError(message);
        console.error("Dashboard loading error:", error);
      } finally {
        setLoadingData(false);
        setRoleResolved(true);
      }
    },
    [loadWorkspaceNotifications, router],
  );

  // =========================================
  // 5. AUTHENTICATION
  // =========================================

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
      if (expiryTimer !== null) {
        window.clearTimeout(expiryTimer);
      }

      expiryTimer = window.setTimeout(
        expireSession,
        Math.max(0, expiresAt.getTime() - Date.now()),
      );
    }

    function checkExpiryWhenPageResumes() {
      const expiresAt = readLoginExpiry();

      if (expiresAt && expiresAt.getTime() <= Date.now()) {
        expireSession();
      }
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

      if (data.session) {
        void loadData(data.session.user.id);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        setSession(nextSession);

        if (event === "SIGNED_IN" && nextSession) {
          if (initialRole === null) setRoleResolved(false);
          scheduleLoginExpiry(startLoginExpiry());
          setLoadingData(true);

          window.setTimeout(() => {
            if (mounted) {
              void loadData(nextSession.user.id);
            }
          }, 0);
        }

        if (event === "SIGNED_OUT") {
          if (expiryTimer !== null) {
            window.clearTimeout(expiryTimer);
          }

          expiryTimer = null;
          clearLoginType();

          setNotifications([]);
          setUsers([]);
          setRole("student");
          setRoleResolved(false);
          setFaceEnrolledAt(null);
          setDataError("");
        }
      },
    );

    document.addEventListener(
      "visibilitychange",
      checkExpiryWhenPageResumes,
    );

    return () => {
      mounted = false;

      if (expiryTimer !== null) {
        window.clearTimeout(expiryTimer);
      }

      document.removeEventListener(
        "visibilitychange",
        checkExpiryWhenPageResumes,
      );

      authListener.subscription.unsubscribe();
    };
  }, [initialRole, loadData, notify, router]);
  useEffect(() => {
  if (!authReady || session) return;

  const privatePageRoots = [
    "/home",
    "/notifications",
    "/identityregistry",
    "/recognition",
    "/faceenrollment",
    "/setting",
    "/about",
    "/videosearch",
  ];

  const isPrivatePage = privatePageRoots.some(
    (root) =>
      pathname === root ||
      pathname.startsWith(`${root}/`),
  );

  if (isPrivatePage) {
    router.replace("/login");
  }
}, [authReady, session, pathname, router]);

  // =========================================
  // 6. REALTIME WORKSPACE NOTIFICATIONS
  // =========================================
// =========================================
// 6. REALTIME WORKSPACE NOTIFICATIONS
// =========================================

useEffect(() => {
  if (!session || role !== "student_affairs") return;

  const supabase = supabaseRef.current;
  if (!supabase) return;

  const channel = supabase
    .channel(`workspace-notifications-${session.user.id}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "workspace_notifications",
      },
      (payload) => {
        // DELETE: Update the local notification list directly.
        // Do not reload the entire dashboard.
        if (payload.eventType === "DELETE") {
          const deletedId = (payload.old as { id?: string }).id;

          if (deletedId) {
            setNotifications((current) =>
              current.filter((item) => item.id !== deletedId),
            );
          }

          return;
        }

        // INSERT / UPDATE: Reload to get the latest workspace data.
        void loadData(session.user.id);
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}, [session, role, loadData]);

useEffect(() => {
  if (!session) return;
  const supabase = supabaseRef.current;
  if (!supabase) return;

  const channel = supabase
    .channel(`personal-notifications-${session.user.id}`)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "notifications",
      filter: `user_id=eq.${session.user.id}`,
    }, (payload) => {
      if (payload.eventType === "DELETE") {
        const deletedId = (payload.old as { id?: string }).id;
        if (deletedId) setNotifications((current) => current.filter((item) => item.id !== deletedId));
        return;
      }

      const row = payload.new as NotificationRow;
      if (!row?.id || (row.category !== "security" && row.category !== "notice")) return;
      setNotifications((current) => {
        const index = current.findIndex((item) => item.id === row.id);
        if (index < 0) return [row, ...current];
        return current.map((item) => item.id === row.id ? { ...item, ...row } : item);
      });
    })
    .subscribe();

  return () => { void supabase.removeChannel(channel); };
}, [session]);
  // =========================================
  // 7. CREATE USER
  // =========================================

  async function createUser(input: UserInput) {
    const supabase = supabaseRef.current;

    if (!supabase || role !== "student_affairs") return;

    if (
      !input.name ||
      input.name.length > 100 ||
      !input.email ||
      input.email.length > 150 ||
      !input.major ||
      !input.academic_year ||
      !input.roll_no ||
      !input.gender
    ) {
      notify("error", "Enter the student’s name, valid email, major, academic year, roll number, and gender.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/admin/users/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json().catch(() => ({})) as { user?: UserRow; error?: string; invitedEmail?: string };
      if (!response.ok || !result.user) throw new Error(result.error || "Could not send the invitation.");

      setUsers((current) => [result.user as UserRow, ...current.filter((user) => user.id !== result.user?.id)]);
      setDialog(null);

      notify("success", `Invitation email sent to ${result.invitedEmail || input.email}.`);

      void writeWorkspaceNotification(
        "identity_created",
        "Student invited",
        `${input.name} was invited to join the university enrollment system.`,
        "/identityregistry",
      );
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  // =========================================
  // 8. UPDATE USER
  // =========================================

  async function updateUser(user: UserRow, input: UserInput) {
    const supabase = supabaseRef.current;

    if (!supabase || role !== "student_affairs") return;

    if (!input.name || input.name.length > 100) {
      notify("error", "Enter a valid student name.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch(`/api/admin/users/${user.auth_user_id || user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json().catch(() => ({})) as { user?: UserRow; error?: string };
      if (!response.ok || !result.user) throw new Error(result.error || "Could not update the student record.");
      const data = result.user;

      setUsers((current) =>
        current.map((row) =>
            row.id === data.id ? data : row,
        ),
      );

      setDialog(null);
      setToast(null);
      setLastUpdatedStudent((previous) => ({ id: data.id, revision: (previous?.revision ?? 0) + 1 }));

      void writeWorkspaceNotification(
        "identity_updated",
        "Student record updated",
        `${data.name} was updated in the student registry.`,
        "/identityregistry",
      );
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  // =========================================
  // 9. DELETE USER
  // =========================================

  async function deleteUser(user: UserRow) {
    const supabase = supabaseRef.current;

    if (!supabase || role !== "student_affairs") return;

    setBusy(true);

    try {
      if (user.auth_user_id) {
        const response = await fetch(
          `/api/admin/users/${user.auth_user_id}`,
          { method: "DELETE" },
        );

        const result = (await response
          .json()
          .catch(() => ({}))) as { error?: string };

        if (!response.ok) {
          throw new Error(
            result.error || "Could not delete the account.",
          );
        }
      } else {
        const { error } = await supabase
          .from("users")
          .delete()
          .eq("id", user.id);

        if (error) throw error;
      }

      setUsers((current) =>
        current.filter((row) => row.id !== user.id),
      );

      setDialog(null);

      notify(
        "success",
        user.auth_user_id
          ? "Account, face profile, and linked identity data deleted."
          : "Directory user deleted.",
      );

      void writeWorkspaceNotification(
        "identity_deleted",
        "Student record removed",
        `${user.name} was removed from the student registry.`,
        "/identityregistry",
      );
    } catch (error) {
      notify("error", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  // =========================================
  // 10. CHANGE USER ROLE
  // =========================================

  async function setUserRole(user: UserRow, newRole: AppRole) {
    const supabase = supabaseRef.current;

    if (
      !supabase ||
      role !== "student_affairs" ||
      !user.auth_user_id ||
      user.role === newRole
    ) {
      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase.rpc("set_user_role", {
        target_user_id: user.auth_user_id,
        new_role: newRole,
      });

      if (error) throw error;

      setUsers((current) =>
        current.map((row) =>
          row.id === user.id
            ? { ...row, role: newRole }
            : row,
        ),
      );

      setLastUpdatedStudent((previous) => ({ id: user.id, revision: (previous?.revision ?? 0) + 1 }));

      void writeWorkspaceNotification(
        "access_role_changed",
        "Access role changed",
        `${user.name}'s role was changed to ${newRole}.`,
        "/identityregistry",
      );

      if (user.auth_user_id === session?.user.id) {
        setRole(newRole);

        if (
          newRole !== "student_affairs" &&
          (activeTab === "users" || activeTab === "setting")
        ) {
          router.replace("/home");
        }

        if (session) {
          void loadData(session.user.id);
        }
      }
    } catch (error) {
      notify("error", getErrorMessage(error));

      if (session) {
        void loadData(session.user.id);
      }
    } finally {
      setBusy(false);
    }
  }

  // =========================================
  // 11. SIGN OUT
  // =========================================

  async function signOut() {
  const supabase = supabaseRef.current;
  if (!supabase) return;

  if (session) {
    await writeNotification(
      session.user.id,
      "security",
      "sign_out",
      "Signed out",
      "Your SSRS session was signed out.",
      "/login",
    );
  }

  const { error } = await supabase.auth.signOut({
    scope: "local",
  });

  if (error) {
    notify("error", error.message);
    return;
  }

  clearLoginType();

  setSession(null);
  setNotifications([]);
  setUsers([]);
  setFaceEnrolledAt(null);

  router.replace("/login");
  router.refresh();
}
  // =========================================
  // 12. SAVE PROFILE
  // =========================================

  async function saveProfile(
    name: string,
    avatar: File | null,
  ): Promise<boolean> {
    const supabase = supabaseRef.current;

    if (!supabase || !session) return false;

    const normalizedName = name.trim();

    if (!normalizedName || normalizedName.length > 100) {
      notify(
        "error",
        "Enter a display name with no more than 100 characters.",
      );
      return false;
    }

    if (
      avatar &&
      (avatar.type !== "image/jpeg" ||
        avatar.size > 5 * 1024 * 1024)
    ) {
      notify(
        "error",
        "The cropped profile photo must be a JPEG smaller than 5 MB.",
      );
      return false;
    }

    setProfileBusy(true);
    let nextAvatarPath: string | null = null;
    const previousAvatarPath = session.user.user_metadata?.avatar_path;
    async function discardUnusedAvatar(path: unknown) {
      if (typeof path !== "string" || !(path.startsWith("student/") || path.startsWith("student_affairs/"))) return;
      try {
        await fetch("/api/private-media/avatar", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path }),
        });
      } catch {
        // Cleanup can be retried without undoing a saved profile.
      }
    }

    try {


      if (avatar) {
        const form = new FormData();
        form.append("image", avatar, "profile.jpg");
        const response = await fetch("/api/private-media/avatar", { method: "POST", body: form, cache: "no-store" });
        const result = await response.json().catch(() => ({})) as { path?: string; error?: string };
        if (!response.ok || !result.path) throw new Error(result.error || "Could not save this profile picture.");
        nextAvatarPath = result.path;
      }

      const { data: updatedProfile, error: profileError } =
        await supabase
          .from("users")
          .update({ name: normalizedName })
          .eq("auth_user_id", session.user.id)
          .select(userSelect)
          .single();

      if (profileError) throw profileError;

      const updatedMetadata: Record<string, string> = {
        name: normalizedName,
      };

      if (nextAvatarPath) {
        updatedMetadata.avatar_path = nextAvatarPath;
        updatedMetadata.avatar_url = "";
      }

      const { data: authData, error: authError } =
        await supabase.auth.updateUser({
          data: updatedMetadata,
        });

      if (authError) throw authError;
      if (nextAvatarPath && previousAvatarPath !== nextAvatarPath) {
        await discardUnusedAvatar(previousAvatarPath);
      }

      setUsers((current) =>
        current.map((user) =>
          user.auth_user_id === session.user.id
            ? (updatedProfile as UserRow)
            : user,
        ),
      );

      if (authData.user) {
        setSession((current) =>
          current
            ? { ...current, user: authData.user! }
            : current,
        );
      }

      notify(
        "success",
        avatar
          ? "Profile changes and cropped picture saved."
          : "Profile changes saved.",
      );

      void writeNotification(
        session.user.id,
        "security",
        "profile_updated",
        "Profile updated",
        "Your username or profile picture was changed.",
        "/setting",
      );

      return true;
    } catch (error) {
      if (nextAvatarPath) await discardUnusedAvatar(nextAvatarPath);
      notify("error", getErrorMessage(error));

      return false;
    } finally {
      setProfileBusy(false);
    }
  }

  // =========================================
  // 13. NAVIGATION
  // =========================================

  function navigate(tab: AppTab) {
    const nextPath = workspaceTabPaths[tab];

    if (typeof nextPath !== "string") {
      console.error("Route is missing for:", tab);
      return;
    }

    if (
      role !== "student_affairs" &&
      (tab === "users" || tab === "setting")
    ) {
      return;
    }

    if (pathname === nextPath) return;

    router.push(nextPath);
  }

  // =========================================
  // 14. MARK ONE NOTIFICATION AS READ
  // =========================================

  async function markNotificationRead(notificationId: string) {
    const supabase = supabaseRef.current;
    if (!supabase || !session) return;

    const notification = notifications.find(
      (row) => row.id === notificationId,
    );

    if (!notification || notification.read_at) return;

    const readAt = new Date().toISOString();

    try {
      if (notification.category === "workspace") {
        if (role !== "student_affairs") return;

        const { error } = await supabase
          .from("workspace_notification_reads")
          .upsert(
            {
              notification_id: notificationId,
              user_id: session.user.id,
              read_at: readAt,
            },
            {
              onConflict: "notification_id,user_id",
            },
          );

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("notifications")
          .update({ read_at: readAt })
          .eq("id", notificationId)
          .eq("user_id", session.user.id)
          .in("category", ["security", "notice"]);

        if (error) throw error;
      }

      setNotifications((current) =>
        current.map((row) =>
          row.id === notificationId
            ? { ...row, read_at: readAt }
            : row,
        ),
      );
    } catch (error) {
      notify("error", getErrorMessage(error));
    }
  }

  // =========================================
  // 15. MARK ALL NOTIFICATIONS AS READ
  // =========================================

  async function markAllNotificationsRead() {
    const supabase = supabaseRef.current;
    if (!supabase || !session) return;

    const readAt = new Date().toISOString();

    try {
      // Personal security notifications

      let securityQuery = supabase
        .from("notifications")
        .update({ read_at: readAt })
        .eq("user_id", session.user.id)
        .in("category", ["security", "notice"])
        .is("read_at", null);

      const { error: securityError } = await securityQuery;

      if (securityError) throw securityError;

      // Shared workspace notifications:
      // Only this Student Affairs user's read status is changed.

      if (role === "student_affairs") {
        const unreadWorkspace = notifications.filter(
          (item) =>
            item.category === "workspace" &&
            !item.read_at,
        );

        if (unreadWorkspace.length > 0) {
          const rows = unreadWorkspace.map((item) => ({
            notification_id: item.id,
            user_id: session.user.id,
            read_at: readAt,
          }));

          const { error: workspaceError } = await supabase
            .from("workspace_notification_reads")
            .upsert(rows, {
              onConflict: "notification_id,user_id",
            });

          if (workspaceError) throw workspaceError;
        }
      }

      setNotifications((current) =>
        current.map((row) =>
          row.read_at ? row : { ...row, read_at: readAt },
        ),
      );
    } catch (error) {
      notify("error", getErrorMessage(error));
    }
  }

  // =========================================
  // 16. DELETE NOTIFICATION
  // =========================================

  async function deleteNotification(
    notificationId: string,
  ): Promise<boolean> {
    const supabase = supabaseRef.current;
    if (!supabase || !session) return false;

    const notification = notifications.find(
      (row) => row.id === notificationId,
    );

    if (!notification) return false;

    try {
      if (notification.category === "workspace") {
        if (role !== "student_affairs") return false;

        const { error } = await supabase
          .from("workspace_notifications")
          .delete()
          .eq("id", notificationId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("notifications")
          .delete()
          .eq("id", notificationId)
          .eq("user_id", session.user.id)
          .in("category", ["security", "notice"]);

        if (error) throw error;
      }

      setNotifications((current) =>
        current.filter((row) => row.id !== notificationId),
      );

      return true;
    } catch (error) {
      notify("error", getErrorMessage(error));
      return false;
    }
  }

  // =========================================
  // 17. AUTH LOADING
  // =========================================

  if (!authReady || (session && !roleResolved)) {
    return (
      <WorkspacePageProvider
        value={{
          notifications: [],
          users: [],
          loading: true,
          busy: false,
          lastUpdatedStudent: null,
          viewerId: null,
          role,
          faceEnrolledAt: null,
          onMarkRead: () => {},
          onMarkAllRead: () => {},
          onDelete: async () => false,
          onNavigate: () => {},
          onCreateUser: () => {},
          onUpdateUser: () => {},
          onDeleteUser: () => {},
          onSetUserRole: () => {},
          onFaceEnrolled: () => {},
        }}
      >
        <DashboardShell
          activeTab={activeTab}
          booting
          roleKnown={roleResolved}
          role={role}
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
          <main
            className={
              activeTab === "notifications"
                ? "min-h-[calc(100vh-76px)] w-full px-3 py-3 sm:px-5 sm:py-5"
                : "mx-auto w-full max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8"
            }
          >
            <WorkspaceLoadingSkeleton activeTab={activeTab} />
          </main>
        </DashboardShell>
      </WorkspacePageProvider>
    );
  }

  if (!session) {
    return <AuthScreen initialMode="signin" />;
  }

  // =========================================
  // 18. DASHBOARD DISPLAY
  // =========================================

  const currentProfile = users.find(
    (user) => user.auth_user_id === session.user.id,
  );

  const displayName =
    currentProfile?.name ||
    session.user.user_metadata?.name ||
    session.user.email?.split("@")[0] ||
    "there";

  const visibleNotifications =
    role === "student_affairs"
      ? notifications
      : notifications.filter(
          (notification) =>
            notification.category !== "workspace",
        );

  return (
    <WorkspacePageProvider
      value={{
        notifications: visibleNotifications,
        users,
        loading: loadingData,
        busy,
        lastUpdatedStudent,
        viewerId: session.user.id,
        role,
        faceEnrolledAt,
        onMarkRead: (id) =>
          void markNotificationRead(id),
        onMarkAllRead: () =>
          void markAllNotificationsRead(),
        onDelete: deleteNotification,
        onNavigate: navigate,
        onCreateUser: () => setDialog({ kind: "create-user" }),
        onUpdateUser: (user) => setDialog({ kind: "update-user", user }),
        onDeleteUser: (user) => setDialog({ kind: "delete-user", user }),
        onSetUserRole: (user, nextRole) =>
          void setUserRole(user, nextRole),
        onFaceEnrolled: (createdAt) => {
          const wasEnrolled = Boolean(faceEnrolledAt);
          setFaceEnrolledAt(createdAt);
          setUsers((current) =>
            current.map((user) =>
              user.auth_user_id === session.user.id
                ? { ...user, face_enrolled_at: createdAt }
                : user,
            ),
          );
          void writeNotification(
            session.user.id,
            "security",
            wasEnrolled ? "face_profile_replaced" : "face_profile_enrolled",
            wasEnrolled ? "Face profile replaced" : "Face profile enrolled",
            wasEnrolled
              ? "Your saved face profile was replaced."
              : "A face profile was enrolled on your account.",
            "/faceenrollment",
          );
        },
      }}
    >
      <ForegroundDeviceNotifications />
      <DashboardShell
        activeTab={activeTab}
        role={role}
        displayName={displayName}
        email={session.user.email || ""}
        avatarUrl={
          typeof session.user.user_metadata?.avatar_path === "string" && session.user.user_metadata.avatar_path
            ? `/api/private-media/avatar?v=${encodeURIComponent(session.user.user_metadata.avatar_path)}`
            : session.user.user_metadata?.avatar_url ? "/api/private-media/avatar?v=local" : null
        }
        profileBusy={profileBusy}
        unreadNotificationCount={visibleNotifications.filter(
          (notification) => !notification.read_at,
        ).length}
        notifications={visibleNotifications}
        loadingNotifications={loadingData}
        onNavigate={navigate}
        onSaveProfile={saveProfile}
        onSignOut={signOut}
      >
        <main
          className={
            activeTab === "notifications"
              ? "min-h-[calc(100vh-76px)] w-full px-3 py-3 sm:px-5 sm:py-5"
              : "mx-auto w-full max-w-[1440px] px-5 py-6 sm:px-8 sm:py-8"
          }
        >
          {dataError && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <div className="flex items-center gap-2">
                <Database size={17} />
                <span>{dataError}</span>
              </div>

              <button
                type="button"
                onClick={() => void loadData(session.user.id)}
                className="font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          {loadingData &&
(activeTab === "overview" ||
  (activeTab === "notifications" &&
    notifications.length === 0)) ? (
  <WorkspaceLoadingSkeleton activeTab={activeTab} />
) : (
  children
)}
        </main>

        {dialog?.kind === "create-user" && role === "student_affairs" && (
          <CreateUserDialog
            busy={busy}
            onClose={() => setDialog(null)}
            onCreate={createUser}
          />
        )}

        {dialog?.kind === "update-user" && role === "student_affairs" && (
          <UpdateUserDialog
            user={dialog.user}
            busy={busy}
            onClose={() => setDialog(null)}
            onUpdate={(input) =>
              updateUser(dialog.user, input)
            }
          />
        )}

        {dialog?.kind === "delete-user" && role === "student_affairs" && (
          <DeleteUserDialog
            user={dialog.user}
            busy={busy}
            onClose={() => setDialog(null)}
            onConfirm={() =>
              void deleteUser(dialog.user)
            }
          />
        )}

        {toast && (
          <Toast toast={toast} onClose={() => setToast(null)} />
        )}
      </DashboardShell>
    </WorkspacePageProvider>
  );
}
