import Link from "next/link";
import { ArrowLeft, Fingerprint, ScanFace, ShieldCheck } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#081321] px-5 py-12 text-slate-100 sm:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: "radial-gradient(circle at 50% 35%, rgba(59,130,246,.25), transparent 34%), linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)", backgroundSize: "auto, 36px 36px, 36px 36px" }} />
      <section className="relative w-full max-w-[640px] rounded-[30px] border border-white/10 bg-[#10243a]/90 p-7 shadow-[0_35px_100px_-50px_rgba(37,99,235,.8)] backdrop-blur sm:p-11">
        <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-300"><Fingerprint size={22} /></span><div><p className="text-sm font-bold tracking-wide">DeepFaces</p><p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-slate-400">Identity platform</p></div></div>
        <div className="mt-12">
          <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-blue-300">ERROR · 404</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-white sm:text-5xl">This page isn’t in the system.</h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-slate-300">The address may be incorrect, or the page may have moved. Head back to your workspace and continue from there.</p>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link href="/home" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500"><ScanFace size={17} /> Open workspace</Link>
          <Link href="/login" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08]"><ArrowLeft size={16} /> Back to sign in</Link>
        </div>
        <div className="mt-9 flex items-center gap-2 border-t border-white/10 pt-5 text-[11px] text-slate-400"><ShieldCheck size={14} className="text-emerald-300" /> Your account and identity data remain protected.</div>
      </section>
    </main>
  );
}
