import type { ReactNode } from "react";
import Dashboard from "@/components/dashboard";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Dashboard />
    </>
  );
}


// import Dashboard from "@/components/dashboard";

// export default function WorkspaceLayout() {
//   return <Dashboard />;
// }
