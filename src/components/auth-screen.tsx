"use client";

import { ArrowRight, CheckSquare2, Database, LockKeyhole, Mail, Sparkles, UsersRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { ToastMessage } from "@/types";
import { createClient, hasSupabaseConfig } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import { AppMark, Field } from "@/components/ui";

export default function AuthScreen() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<ToastMessage | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasSupabaseConfig) return;
    setBusy(true);
    setMessage(null);

    try {
      const supabase = createClient();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage({ kind: "info", message: "Account created. Check your email to confirm it, then sign in." });
        }
      }
    } catch (error) {
      setMessage({ kind: "error", message: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f6f7fb] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(480px,0.85fr)]">
      <section className="relative hidden overflow-hidden bg-[#111827] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -right-36 top-24 size-[520px] rounded-full border border-white/[0.06]" />
        <div className="absolute -right-16 top-44 size-[360px] rounded-full border border-white/[0.06]" />
        <div className="absolute -right-2 top-60 size-[220px] rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative flex items-center gap-3"><AppMark /><div><div className="text-sm font-bold tracking-wide">DeepFaces</div><div className="mt-0.5 text-xs text-slate-400">Workspace</div></div></div>
        <div className="relative max-w-xl py-20">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-xs font-semibold text-violet-200"><Sparkles size={14} /> A clearer way to stay on track</div>
          <h1 className="max-w-lg text-5xl font-semibold leading-[1.12] tracking-[-0.04em] xl:text-6xl">Good work starts with a clear view.</h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-400">Keep your people and priorities together in one calm, focused workspace.</p>
          <div className="mt-12 grid max-w-md grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><CheckSquare2 size={19} className="text-violet-300" /><p className="mt-5 text-sm font-medium">Tasks in one place</p><p className="mt-1 text-xs text-slate-400">Make progress easy to see.</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><UsersRound size={19} className="text-sky-300" /><p className="mt-5 text-sm font-medium">People together</p><p className="mt-1 text-xs text-slate-400">Keep your workspace connected.</p></div>
          </div>
        </div>
        <p className="relative text-xs text-slate-500">A focused workspace for your team.</p>
      </section>

      <section className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-10">
        <div className="mb-7 flex items-center gap-3 lg:hidden"><AppMark small /><div><div className="text-sm font-bold text-slate-900">DeepFaces</div><div className="mt-0.5 text-xs text-slate-500">Workspace</div></div></div>
        <div className="w-full max-w-[420px] rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_20px_80px_-38px_rgba(15,23,42,0.24)] sm:p-9">
          <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Welcome {mode === "signin" ? "back" : "aboard"}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{mode === "signin" ? "Sign in to your account" : "Create your account"}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{mode === "signin" ? "Enter your details to open your workspace." : "Set up your account to get your workspace started."}</p></div>
          {!hasSupabaseConfig && <div className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm leading-5 text-amber-900"><Database size={18} className="mt-0.5 shrink-0" /><div><strong className="font-semibold">Connect Supabase first.</strong><br />Copy <code className="rounded bg-amber-100 px-1">.env.example</code> to <code className="rounded bg-amber-100 px-1">.env.local</code>, add your project URL and publishable key, then restart the app.</div></div>}
          <form className="space-y-4" onSubmit={handleSubmit}>
            {mode === "signup" && <Field label="Full name" icon={<UsersRound size={17} />}><input required maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Taylor Morgan" className="field-input" /></Field>}
            <Field label="Email address" icon={<Mail size={17} />}><input required type="email" maxLength={150} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" className="field-input" /></Field>
            <Field label="Password" icon={<LockKeyhole size={17} />}><input required type="password" minLength={6} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" className="field-input" /></Field>
            {message && <p role={message.kind === "error" ? "alert" : "status"} className={`rounded-xl px-3.5 py-3 text-sm leading-5 ${message.kind === "error" ? "bg-rose-50 text-rose-800" : "bg-sky-50 text-sky-800"}`}>{message.message}</p>}
            <button disabled={busy || !hasSupabaseConfig} type="submit" className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}{!busy && <ArrowRight size={17} />}</button>
          </form>
          <div className="my-6 flex items-center gap-3"><div className="h-px flex-1 bg-slate-100" /><span className="text-xs text-slate-400">or</span><div className="h-px flex-1 bg-slate-100" /></div>
          <p className="text-center text-sm text-slate-500">{mode === "signin" ? "New to DeepFaces?" : "Already have an account?"}{" "}<button type="button" onClick={() => { setMessage(null); setMode(mode === "signin" ? "signup" : "signin"); }} className="font-semibold text-violet-700 hover:text-violet-800">{mode === "signin" ? "Create an account" : "Sign in"}</button></p>
          <div className="mt-7 flex items-center justify-center gap-2 text-[11px] text-slate-400"><LockKeyhole size={12} /> Secured by Supabase Auth</div>
        </div>
      </section>
    </main>
  );
}
