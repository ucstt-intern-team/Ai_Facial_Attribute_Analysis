import type { AppTab } from "@/types";

export const workspaceTabPaths: Record<AppTab, string> = {
  overview: "/home",
  notifications: "/notifications",
  users: "/identityregistry",
  search: "/recognition",
  "video-search": "/videosearch",
  "face-matching": "/facematching",
  face: "/faceenrollment",
  notices: "/notices",
  setting: "/setting",
  about: "/about",
};

export function workspaceTabFromPath(pathname: string | null): AppTab {
  const match = Object.entries(workspaceTabPaths).find(([, path]) => path === pathname);
  return (match?.[0] as AppTab | undefined) ?? "overview";
}
