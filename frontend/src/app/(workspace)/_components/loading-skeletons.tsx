import type { AppTab } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";

export function AuthLoadingSkeleton() {
  return (
    <main aria-busy="true" aria-label="Checking your session" className="grid min-h-screen bg-[#050B16] text-white lg:grid-cols-2">
      <section aria-hidden="true" className="relative hidden overflow-hidden border-r border-white/[0.06] bg-[#070D18] p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-2xl bg-white/10" />
          <div className="space-y-2"><Skeleton className="h-4 w-28 bg-white/10" /><Skeleton className="h-2.5 w-36 bg-white/10" /></div>
        </div>
        <div className="max-w-lg space-y-5">
          <Skeleton className="h-6 w-40 rounded-full bg-white/10" />
          <Skeleton className="h-12 w-[82%] bg-white/10" />
          <Skeleton className="h-12 w-[65%] bg-white/10" />
          <Skeleton className="h-4 w-[88%] bg-white/10" />
          <Skeleton className="h-4 w-[72%] bg-white/10" />
          <div className="grid grid-cols-2 gap-3 pt-5"><Skeleton className="h-24 rounded-2xl bg-white/10" /><Skeleton className="h-24 rounded-2xl bg-white/10" /></div>
        </div>
        <Skeleton className="h-3 w-48 bg-white/10" />
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[450px] space-y-7 rounded-[32px] border border-white/[0.13] bg-white/[0.055] p-7 sm:p-10">
          <div className="space-y-4"><Skeleton className="size-14 rounded-2xl bg-white/10" /><Skeleton className="h-3 w-28 bg-white/10" /><Skeleton className="h-9 w-56 bg-white/10" /><Skeleton className="h-4 w-full bg-white/10" /></div>
          <div className="space-y-5"><Skeleton className="h-14 w-full rounded-2xl bg-white/10" /><Skeleton className="h-14 w-full rounded-2xl bg-white/10" /><Skeleton className="h-14 w-full rounded-2xl bg-white/10" /><Skeleton className="h-14 w-full rounded-2xl bg-blue-400/20" /></div>
        </div>
        <span className="sr-only">Checking your session…</span>
      </section>
    </main>
  );
}

export function SettingsLoadingSkeleton() {
  return (
    <section role="status" aria-label="Loading face model settings" aria-busy="true" className="mx-auto max-w-5xl space-y-5">
      <span className="sr-only">Loading face model settings…</span>
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-7">
        <div className="w-full max-w-2xl space-y-3">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-full max-w-xl" />
        </div>
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <Skeleton className="h-20 rounded-2xl" />
      {[0, 1, 2].map((section) => (
        <div key={section} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-7">
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-full max-w-2xl" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: section === 2 ? 4 : 3 }, (_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-3 w-[82%]" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export function WorkspaceLoadingSkeleton({ activeTab }: { activeTab: AppTab }) {
  if (activeTab === "notifications" || activeTab === "users") {
    const isIdentityPage = activeTab === "users";
    return (
      <section role="status" aria-label={isIdentityPage ? "Loading student registry" : "Loading notifications"} aria-busy="true" className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/20 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/20">
        <span className="sr-only">Loading {isIdentityPage ? "student registry" : "notifications"}…</span>
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 dark:border-slate-700 sm:px-6"><Skeleton className="h-9 w-52 rounded-xl bg-slate-200 dark:bg-slate-700" /><Skeleton className="h-10 w-full max-w-[250px] rounded-xl bg-slate-200 dark:bg-slate-700" /></div>
        <div className="space-y-0 divide-y divide-slate-100 dark:divide-slate-700">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="flex items-center gap-4 px-5 py-5 sm:px-6">
            <Skeleton className="size-9 shrink-0 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="min-w-0 flex-1 space-y-2"><Skeleton className="h-3.5 w-[42%] bg-slate-200 dark:bg-slate-700" /><Skeleton className="h-3 w-[26%] bg-slate-200 dark:bg-slate-700" /></div>
            {!isIdentityPage && <><Skeleton className="hidden h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-700 sm:block" /><Skeleton className="hidden h-3 w-20 bg-slate-200 dark:bg-slate-700 md:block" /></>}
            {isIdentityPage && <Skeleton className="hidden h-3 w-20 bg-slate-200 dark:bg-slate-700 sm:block" />}
            <Skeleton className="h-8 w-16 rounded-lg bg-slate-200 dark:bg-slate-700" />
          </div>)}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 dark:border-slate-700 sm:px-6"><Skeleton className="h-3 w-32 bg-slate-200 dark:bg-slate-700" /><Skeleton className="h-3 w-16 bg-slate-200 dark:bg-slate-700" /></div>
      </section>
    );
  }

  if (activeTab === "about") {
    return (
      <div role="status" aria-label="Loading About us page" aria-busy="true" className="space-y-6">
        <span className="sr-only">Loading About us page…</span>
        <section className="space-y-5 rounded-[28px] bg-[#10243a] p-7 sm:p-10">
          <Skeleton className="h-3 w-28 bg-white/15" />
          <Skeleton className="h-10 w-[76%] bg-white/15" />
          <Skeleton className="h-4 w-[82%] bg-white/15" />
          <Skeleton className="h-4 w-[65%] bg-white/15" />
          <Skeleton className="h-8 w-48 rounded-full bg-white/15" />
        </section>
        <section className="grid gap-4 md:grid-cols-3"><Skeleton className="h-48 rounded-[22px]" /><Skeleton className="h-48 rounded-[22px]" /><Skeleton className="h-48 rounded-[22px]" /></section>
        <Skeleton className="h-36 rounded-[22px]" />
      </div>
    );
  }

  return (
    <div role="status" aria-label="Loading identity workspace" aria-busy="true" className="space-y-6">
      <span className="sr-only">Loading identity workspace…</span>
      <section className="grid min-h-[330px] gap-6 rounded-[26px] border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-[1.15fr_.85fr] lg:p-10">
        <div className="flex flex-col justify-between gap-8">
          <div className="space-y-5"><Skeleton className="h-3 w-52" /><Skeleton className="h-12 w-[78%]" /><Skeleton className="h-12 w-[56%]" /><Skeleton className="h-4 w-[88%]" /><Skeleton className="h-4 w-[71%]" /><div className="flex gap-3 pt-2"><Skeleton className="h-10 w-32 rounded-xl" /><Skeleton className="h-10 w-28 rounded-xl" /></div></div>
          <div className="flex items-center gap-5 border-t border-slate-100 pt-4"><Skeleton className="h-3 w-28" /><Skeleton className="h-3 w-24" /><Skeleton className="h-3 w-32" /></div>
        </div>
        <Skeleton className="min-h-[245px] w-full rounded-[20px] bg-slate-100" />
      </section>
      <section className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-32 rounded-[20px]" /><Skeleton className="h-32 rounded-[20px]" /><Skeleton className="h-32 rounded-[20px]" /></section>
      <section className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]"><Skeleton className="h-[340px] rounded-[22px]" /><div className="space-y-5"><Skeleton className="h-[210px] rounded-[22px]" /><Skeleton className="h-[115px] rounded-[22px]" /></div></section>
    </div>
  );
}
