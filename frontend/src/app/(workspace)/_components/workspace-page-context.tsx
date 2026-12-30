"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AppRole, AppTab, NotificationRow, UserRow } from "@/types";

export type WorkspacePageContextValue = {
  notifications: NotificationRow[];
  users: UserRow[];
  loading: boolean;
  busy: boolean;
  lastUpdatedStudent: { id: number; revision: number } | null;
  role: AppRole;
  viewerId: string | null;
  faceEnrolledAt: string | null;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => Promise<boolean>;
  onNavigate: (tab: AppTab) => void;
  onCreateUser: () => void;
  onUpdateUser: (user: UserRow) => void;
  onDeleteUser: (user: UserRow) => void;
  onSetUserRole: (user: UserRow, role: AppRole) => void;
  onFaceEnrolled: (createdAt: string) => void;
};

const WorkspacePageContext = createContext<WorkspacePageContextValue | null>(null);

export function WorkspacePageProvider({ value, children }: { value: WorkspacePageContextValue; children: ReactNode }) {
  return <WorkspacePageContext.Provider value={value}>{children}</WorkspacePageContext.Provider>;
}

export function useWorkspacePage() {
  const context = useContext(WorkspacePageContext);
  if (!context) {
    throw new Error("Workspace pages must be rendered inside the Dashboard provider.");
  }
  return context;
}
