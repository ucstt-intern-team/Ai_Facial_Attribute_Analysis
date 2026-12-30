"use client";

import { ArrowRight, Bell, CheckCircle2, ChevronUp, ContactRound, Info, LayoutDashboard, LogOut, PresentationIcon, ScanFace, SettingsIcon, UserRound, UserRoundSearch } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSidebar, Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import type { LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { AppRole, AppTab } from "@/types";
import type { NotificationRow } from "@/types";
import { AppMark, Avatar, ModalFrame } from "@/components/ui";
import ProfileEditor from "./profile-editor";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { PersonStandingIcon } from "lucide-react/dist/lucide-react.suffixed.js";


type Props = {
  activeTab: AppTab;
  booting?: boolean;
  roleKnown?: boolean;
  role: AppRole;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  profileBusy: boolean;
  unreadNotificationCount: number;
  notifications: NotificationRow[];
  loadingNotifications: boolean;
  children: ReactNode;
  onNavigate: (tab: AppTab) => void;
  onSaveProfile: (name: string, avatar: File | null) => Promise<boolean>;
  onSignOut: () => void | Promise<void>;
};

const studentAffairsNavItems: { id: AppTab; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "University dashboard", icon: LayoutDashboard },
  { id: "users", label: "Student registry", icon: ContactRound },
  { id: "face-matching", label: "Student face search", icon: UserRoundSearch },
  { id: "search", label: "Face recognition", icon: PresentationIcon },
  { id: "face", label: "Face enrollment", icon: ScanFace },
  { id: "notices", label: "Notice board", icon: Bell },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "setting", label: "Model information", icon: SettingsIcon },
  { id: "about", label: "About the system", icon: Info },
];

const studentNavItems: { id: AppTab; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "University dashboard", icon: LayoutDashboard },
  { id: "face-matching", label: "Face check", icon: UserRoundSearch },
  { id: "search", label: "Face recognition", icon: PresentationIcon },
  { id: "face", label: "Face enrollment", icon: ScanFace },
  { id: "notices", label: "Notice board", icon: Bell },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "about", label: "About the system", icon: Info },
];

export default function DashboardShell(props: Props) {
  return (
    <SidebarProvider
      defaultOpen
      style={{ "--sidebar-width": "16rem", "--sidebar-width-icon": "3rem" } as CSSProperties}
    >
      <DashboardLayout {...props} />
    </SidebarProvider>
  );
}

function DashboardLayout({ activeTab, booting = false, roleKnown = !booting, role, displayName, email, avatarUrl, profileBusy, unreadNotificationCount, notifications, loadingNotifications, children, onNavigate, onSaveProfile, onSignOut }: Props) {
  const { setOpenMobile } = useSidebar();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [accountPanel, setAccountPanel] = useState<"account" | "notifications" | null>(null);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    if (!accountMenuOpen) return;
    function handlePointerDown(event: MouseEvent) {
      if (!accountMenuRef.current?.contains(event.target as Node)) setAccountMenuOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setAccountMenuOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  function navigate(tab: AppTab) {
    onNavigate(tab);
    setAccountPanel(null);
    setOpenMobile(false);
  }

  const navItems = role === "student_affairs" ? studentAffairsNavItems : studentNavItems;
  const displayedNavItems = roleKnown ? navItems : [];
  const title = activeTab === "overview"
    ? "University dashboard"
    : activeTab === "notifications"
      ? "Notifications"
      : activeTab === "users"
        ? "Student registry"
        : activeTab === "face"
          ? "Face enrollment"
          : activeTab === "search"
            ? "Face recognition"
            : activeTab === "video-search"
              ? "Video search"
              : activeTab === "face-matching"
              ? (role === "student_affairs" ? "Student face search" : "Face check")
              : activeTab === "about"
              ? "About the system"
              : activeTab === "notices"
                ? "Notice board"
                : "Model information";
  const PageIcon = displayedNavItems.find((item) => item.id === activeTab)?.icon ?? LayoutDashboard;

  return (
    <>
      <Sidebar collapsible="icon" variant="inset">
        <SidebarHeader className="border-b border-sidebar-border py-3">
          <div className="flex items-center gap-3 px-1">
            <AppMark small />
            <div className="min-w-0 group-data-[collapsible=icon]:hidden"><div className="text-sm font-bold tracking-wide text-white">Campus Enrollment</div><div className="mt-0.5 text-[11px] text-slate-400">University student services</div></div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              {roleKnown ? (
                <SidebarMenu>
                  {displayedNavItems.map(({ id, label, icon: Icon }) => (
                    <SidebarMenuItem key={id}>
                      <SidebarMenuButton
                        type="button"
                        isActive={activeTab === id}
                        tooltip={label}
                        aria-disabled={booting}
                        tabIndex={booting ? -1 : 0}
                        onClick={() => { if (!booting) navigate(id); }}
                        className="h-10 text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 data-active:bg-blue-500/20 data-active:text-blue-100"
                      >
                        <Icon className="text-slate-500 group-hover/menu-button:text-slate-300 group-data-[active=true]/menu-button:text-blue-300" />
                        <span>{label}</span>
                      </SidebarMenuButton>
                      {id === "notifications" && unreadNotificationCount > 0 && <SidebarMenuBadge className="bg-blue-400 text-[#0c1b2d]">{unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              ) : (
                <div aria-label="Loading navigation" aria-busy="true" className="space-y-2 px-3 py-2">
                  {Array.from({ length: 7 }, (_, index) => (
                    <div key={index} className="h-10 animate-pulse rounded-lg bg-white/[0.05]" />
                  ))}
                </div>
              )}
            </SidebarGroupContent>
          </SidebarGroup>

        </SidebarContent>

        <SidebarFooter className="relative border-t border-sidebar-border">
          <div ref={accountMenuRef} className="relative">
            {accountMenuOpen && <div role="menu" aria-label="Account menu" className="absolute bottom-[calc(100%+0.6rem)] left-0 right-0 z-50 overflow-hidden rounded-xl border border-white/10 bg-[#10243a] p-1.5 text-slate-100 shadow-[0_20px_45px_-18px_rgba(0,0,0,.75)] group-data-[collapsible=icon]:bottom-0 group-data-[collapsible=icon]:left-[calc(100%+0.75rem)] group-data-[collapsible=icon]:right-auto group-data-[collapsible=icon]:w-[230px]">
              <div className="flex items-center gap-3 px-3 py-3"><Avatar user={{ id: 1, name: displayName }} src={avatarUrl} size="small" /><div className="min-w-0"><p className="truncate text-xs font-semibold">{displayName}</p><p className="mt-0.5 truncate text-[10px] text-slate-400">{email}</p><p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-blue-300">{role === "student_affairs" ? "Student Affairs" : "Student"}</p></div></div>
              <div className="my-1 h-px bg-white/10" />
              <button type="button" role="menuitem" onClick={() => { setAccountMenuOpen(false); setAccountPanel("account"); }} className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-slate-200 transition hover:bg-white/[0.07] hover:text-white"><UserRound size={15} className="text-slate-400" /> Account</button>
              <button type="button" role="menuitem" onClick={() => { setAccountMenuOpen(false); setAccountPanel("notifications"); }} className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-medium text-slate-200 transition hover:bg-white/[0.07] hover:text-white"><Bell size={15} className="text-slate-400" /> Notifications{unreadNotificationCount > 0 && <span className="ml-auto rounded-full bg-blue-400 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0c1b2d]">{unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}</span>}</button>
              <div className="my-1 h-px bg-white/10" />
              <button type="button" role="menuitem" onClick={() => { setAccountMenuOpen(false); setSignOutConfirmOpen(true); }} className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs font-semibold text-slate-200 transition hover:bg-rose-500/15 hover:text-rose-200"><LogOut size={15} /> Sign out</button>
            </div>}
            <button type="button" aria-disabled={booting} tabIndex={booting ? -1 : 0} aria-haspopup="menu" aria-expanded={accountMenuOpen} aria-label="Open account menu" onClick={() => { if (!booting) setAccountMenuOpen((open) => !open); }} className={`flex h-12 w-full items-center gap-3 rounded-xl px-2 text-left text-slate-100 transition hover:bg-white/[0.06] ${booting ? "pointer-events-none opacity-70" : ""}`}>
              <Avatar user={{ id: 1, name: displayName }} src={avatarUrl} size="small" />
              <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden"><span className="block truncate text-xs font-semibold">{displayName}</span><span className="mt-0.5 block truncate text-[10px] text-slate-400">{email}</span></span>
              <ChevronUp size={15} className={`shrink-0 text-slate-500 transition group-data-[collapsible=icon]:hidden ${accountMenuOpen ? "rotate-180" : ""}`} />
            </button>
          </div>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0 bg-[var(--app-background)] transition-colors duration-300">
       <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[var(--border-color)] bg-[var(--card-background)]/95 px-5 backdrop-blur transition-colors duration-300 sm:px-8">

  {/* Left Side - Existing Header */}
  <div className="flex items-center gap-3">
    <SidebarTrigger
      aria-disabled={booting}
      tabIndex={booting ? -1 : 0}
      aria-label="Toggle sidebar"
      className={`-ml-2 size-9 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 ${booting ? "pointer-events-none opacity-70" : ""}`}
    />

    <div>
      <p className="text-[11px] font-medium text-[var(--secondary-text)]">
        Campus Enrollment <span className="px-1">/</span>
       <span className="text-[var(--primary-text)]">{title}</span>
      </p>

      <h1 className="mt-0.5 flex items-center gap-2 text-sm font-bold text-[var(--primary-text)]">
        <span className="flex size-6 items-center justify-center rounded-md bg-blue-50 text-blue-700">
          <PageIcon size={14} />
        </span>
        {title}
      </h1>
    </div>
  </div>

  {/* Right Side - Theme Toggle */}
  <button
    type="button"
    aria-label="Toggle theme"
    onClick={() =>
      setTheme(theme === "dark" ? "light" : "dark")
    }
    className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-all duration-200 hover:bg-slate-100 hover:text-slate-900"
  >
    {mounted && (
      theme === "dark" ? (
        <Sun size={19} />
      ) : (
        <Moon size={19} />
      )
    )}
  </button>

</header>
        {children}
      </SidebarInset>
      {accountPanel === "account" && <ModalFrame title="Edit profile" onClose={() => setAccountPanel(null)} width="max-w-[540px]">
        <ProfileEditor
          displayName={displayName}
          email={email}
          role={role}
          avatarUrl={avatarUrl}
          busy={profileBusy}
          onCancel={() => setAccountPanel(null)}
          onSave={onSaveProfile}
        />
      </ModalFrame>}
      {accountPanel === "notifications" && <ModalFrame title="Notifications" onClose={() => setAccountPanel(null)} width="max-w-[460px]">
        <div className="space-y-3 p-5 sm:p-6">
          {unreadNotificationCount > 0 ? <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-blue-700"><Bell size={17} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-900">{unreadNotificationCount} unread {unreadNotificationCount === 1 ? "alert" : "alerts"}</p><p className="mt-1 text-xs leading-5 text-slate-500">Security events and workspace changes are saved in your notification center.</p><button type="button" onClick={() => navigate("notifications")} className="mt-2 text-xs font-semibold text-blue-700 hover:text-blue-900">Open notification center <ArrowRight size={13} className="ml-1 inline" /></button></div></div> : <div className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><CheckCircle2 size={17} className="text-blue-600" /> You’re all caught up</div><p className="mt-1.5 text-xs leading-5 text-slate-500">No unread security or workspace alerts.</p><button type="button" onClick={() => navigate("notifications")} className="mt-2 text-xs font-semibold text-blue-700 hover:text-blue-900">Open notification center <ArrowRight size={13} className="ml-1 inline" /></button></div>}
          {notifications.slice(0, 3).map((notification) => <div key={notification.id} className={`rounded-xl border px-3.5 py-3 ${notification.read_at ? "border-slate-100 bg-white" : "border-blue-100 bg-blue-50/40"}`}><div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-semibold text-slate-800">{notification.title}</p><span className="shrink-0 text-[9px] uppercase tracking-wide text-slate-400">{notification.category}</span></div><p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-500">{notification.message}</p></div>)}
          <button type="button" onClick={() => navigate("face")} className="flex w-full items-start gap-3 rounded-xl border border-slate-100 p-4 text-left transition hover:border-blue-100 hover:bg-blue-50/50"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><ScanFace size={17} /></span><span><span className="block text-sm font-semibold text-slate-900">Face enrollment</span><span className="mt-1 block text-xs leading-5 text-slate-500">Capture five guided head poses to set up your face profile.</span></span></button>
          <p className="px-1 text-[10px] leading-4 text-slate-400">{loadingNotifications ? "Updating notifications…" : "Alerts are saved here. Enable device alerts from Notifications to receive browser notifications."}</p>
        </div>
      </ModalFrame>}
      {signOutConfirmOpen && <ModalFrame title="Sign out?" onClose={() => setSignOutConfirmOpen(false)} width="max-w-[420px]">
        <div className="p-5 sm:p-6">
          <p className="text-sm leading-6 text-slate-600">Are you sure you want to sign out of your Campus Enrollment account?</p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setSignOutConfirmOpen(false)} className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Stay signed in</button>
            <button type="button" onClick={() => { setSignOutConfirmOpen(false); void onSignOut(); }} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-700"><LogOut size={15} /> Sign out</button>
          </div>
        </div>
      </ModalFrame>}
    </>
  );
}
