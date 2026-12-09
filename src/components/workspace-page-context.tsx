"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AppRole, NotificationRow } from "@/types";

export type WorkspacePageContextValue = {
  notifications: NotificationRow[];
  loading: boolean;
  role: AppRole;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => Promise<boolean>;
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
