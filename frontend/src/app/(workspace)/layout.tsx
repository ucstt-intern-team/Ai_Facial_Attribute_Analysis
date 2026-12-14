import type { ReactNode } from "react";
import Dashboard from "./_components/dashboard";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <Dashboard>{children}</Dashboard>;
}
