"use client";

import { ArrowRight, CheckSquare2, LayoutDashboard, LogOut, Menu, Plus, UsersRound, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { AppTab } from "@/types";
import { AppMark, Avatar } from "@/components/ui";

type Props = {
  activeTab: AppTab;
  displayName: string;
  email: string;
  taskCount: number;
  children: ReactNode;
  onNavigate: (tab: AppTab) => void;
  onSignOut: () => void;
  onCreateTask: () => void;
};

const navItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "tasks", label: "Tasks", icon: CheckSquare2 },
  { id: "users", label: "Users", icon: UsersRound },
] as const;

export default function DashboardShell({ activeTab, displayName, email, taskCount, children, onNavigate, onSignOut, onCreateTask }: Props) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function navigate(tab: AppTab) {
    onNavigate(tab);
    setMobileMenuOpen(false);
  }

  function SidebarContent({ mobile = false }: { mobile?: boolean }) {
    return (
      <>
        <div className="flex items-center gap-3 px-1">
          <AppMark small />
          <div><div className="text-sm font-bold tracking-wide text-white">DeepFaces</div><div className="mt-0.5 text-[11px] text-slate-400">Workspace</div></div>
          {mobile && <button type="button" aria-label="Close menu" className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" onClick={() => setMobileMenuOpen(false)}><X size={19} /></button>}
        </div>

        <div className="mt-11 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Workspace</div>
        <nav className="mt-3 space-y-1" aria-label="Main navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => navigate(id)} className={`group flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition ${activeTab === id ? "bg-violet-500/15 text-violet-200" : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"}`}>
              <Icon size={18} className={activeTab === id ? "text-violet-300" : "text-slate-500 group-hover:text-slate-300"} />
              <span className="flex-1">{label}</span>
              {id === "tasks" && taskCount > 0 && <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${activeTab === id ? "bg-violet-400/20 text-violet-200" : "bg-white/10 text-slate-400"}`}>{taskCount}</span>}
            </button>
          ))}
        </nav>

        <div className="mt-auto">
          <div className="mb-4 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200"><span className="text-violet-300">✦</span> Keep things moving</div>
            <p className="mt-2 text-[11px] leading-5 text-slate-400">A small step forward is still progress. Keep your team in the loop.</p>
            <button type="button" onClick={onCreateTask} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 transition hover:text-violet-200">Add a task <ArrowRight size={13} /></button>
          </div>
          <div className="flex items-center gap-3 rounded-xl px-1 py-2">
            <Avatar user={{ id: 1, name: displayName }} size="small" />
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-200">{displayName}</p><p className="mt-0.5 truncate text-[10px] text-slate-500">{email}</p></div>
            <button type="button" onClick={onSignOut} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white"><LogOut size={16} /></button>
          </div>
        </div>
      </>
    );
  }

  const title = activeTab === "overview" ? "Overview" : activeTab === "tasks" ? "Tasks" : "Users";

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-white/[0.06] bg-[#111827] px-5 py-6 lg:flex"><SidebarContent /></aside>
      {mobileMenuOpen && <div className="fixed inset-0 z-50 lg:hidden"><button type="button" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" /><aside className="absolute inset-y-0 left-0 flex w-[285px] flex-col bg-[#111827] px-5 py-6 shadow-2xl"><SidebarContent mobile /></aside></div>}

      <div className="min-h-screen lg:pl-[252px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Open menu" onClick={() => setMobileMenuOpen(true)} className="inline-flex size-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 lg:hidden"><Menu size={20} /></button>
            <div><p className="text-[11px] font-medium text-slate-400">Workspace <span className="px-1">/</span> <span className="text-slate-600">{title}</span></p><h1 className="mt-0.5 text-sm font-bold text-slate-900">{title}</h1></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block"><p className="text-xs font-semibold text-slate-700">{displayName}</p><p className="mt-0.5 max-w-[180px] truncate text-[10px] text-slate-400">{email}</p></div>
            <Avatar user={{ id: 1, name: displayName }} size="small" />
            <button type="button" onClick={onSignOut} className="ml-1 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"><LogOut size={15} /><span className="hidden sm:inline">Sign out</span></button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
