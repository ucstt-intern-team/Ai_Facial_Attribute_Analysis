
"use client";

import {
  ArrowRight,
  ScanFace,
  ShieldCheck,
  Fingerprint,
  LockKeyhole,
  LoaderCircle,
  Mail,
  UserRound,
  Eye,
  EyeOff,
  Scan,
} from "lucide-react";

import { useState, type FormEvent } from "react";
import type { ToastMessage } from "@/types";
import {
  createClient,
  hasSupabaseConfig,
} from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";

export default function AuthScreen() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<ToastMessage | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hasSupabaseConfig) return;

    setBusy(true);
    setMessage(null);

    try {
      const supabase = createClient();

      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() },
          },
        });

        if (error) throw error;

        if (!data.session) {
          setMessage({
            kind: "info",
            message:
              "Account created! Check your email to confirm your account.",
          });
        } else {
          setMessage({
            kind: "success",
            message: "Account created successfully!",
          });
        }
      }
    } catch (error) {
      setMessage({
        kind: "error",
        message: getErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050B16] text-white lg:grid lg:grid-cols-2">

      {/* BACKGROUND LIGHTING */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-600/15 blur-[150px]" />

      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[150px]" />

      {/* ================================= */}
      {/* LEFT SIDE - FACIAL SCANNING IMAGE */}
      {/* ================================= */}

      <section className="relative min-h-[650px] overflow-hidden border-r border-white/[0.06] bg-[#070D18] lg:min-h-screen">

        {/* FACE IMAGE */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/face-scan.png')" }}
        />

        {/* IMAGE OVERLAYS */}
        <div className="absolute inset-0 bg-[#050B16]/20" />

        <div className="absolute inset-0 bg-gradient-to-t from-[#050B16]/95 via-[#050B16]/10 to-[#050B16]/50" />

        <div className="absolute inset-0 bg-gradient-to-r from-[#050B16]/30 to-transparent" />

        {/* BRAND */}
        <div className="absolute left-8 top-8 z-20 flex items-center gap-3 sm:left-12 sm:top-10">

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-400/10 shadow-[0_0_30px_rgba(34,211,238,0.15)] backdrop-blur-xl">
            <ScanFace size={25} className="text-cyan-300" />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              DeepFaces<span className="text-cyan-400">.</span>
            </h1>

            <p className="mt-0.5 text-[9px] tracking-[0.28em] text-slate-400">
              COMPUTER VISION PLATFORM
            </p>
          </div>

        </div>

        {/* SCAN INDICATOR */}
        <div className="absolute right-8 top-9 z-20 hidden items-center gap-2 rounded-full border border-cyan-300/20 bg-black/30 px-4 py-2 backdrop-blur-xl sm:flex">

          <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee]" />

          <span className="text-[10px] tracking-widest text-cyan-200">
            AI VISION
          </span>

        </div>

        {/* FLOATING TEXT - NO BOX */}
        <div className="absolute bottom-10 left-6 right-6 z-10 sm:bottom-14 sm:left-12 sm:right-12">

          {/* SECTION LABEL */}
          <div className="mb-5 flex items-center gap-2">

            <Scan size={15} className="text-cyan-400" />

            <span className="text-[10px] font-semibold tracking-[0.25em] text-cyan-300">
              INTELLIGENT FACE ANALYSIS
            </span>

          </div>

          {/* MAIN HEADING */}
          <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">

            Beyond the

            <br />

            <span className="bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent">
              human face.
            </span>

          </h2>

          {/* DESCRIPTION */}
          <p className="mt-5 max-w-md text-sm leading-7 text-slate-200/80">
            Advanced facial attribute analysis and identity
            verification through intelligent computer vision.
          </p>

          {/* FEATURES */}
          <div className="mt-7 flex flex-wrap gap-3">

            <div className="flex items-center gap-2 rounded-full bg-black/20 px-4 py-2.5 text-xs text-white/90 backdrop-blur-sm">

              <ScanFace size={16} className="text-cyan-400" />

              Face Detection

            </div>

            <div className="flex items-center gap-2 rounded-full bg-black/20 px-4 py-2.5 text-xs text-white/90 backdrop-blur-sm">

              <ShieldCheck size={16} className="text-cyan-400" />

              Face Verification

            </div>

          </div>

        </div>

      </section>

      {/* ================================= */}
      {/* RIGHT SIDE - LOGIN FORM */}
      {/* ================================= */}

      <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-14 sm:px-10 lg:px-14">

        {/* AMBIENT LIGHTS */}
        <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />

        <div className="pointer-events-none absolute bottom-0 left-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />

        {/* LOGIN GLASS CARD */}
        <div className="relative z-10 w-full max-w-[450px] overflow-hidden rounded-[32px] border border-white/[0.13] bg-white/[0.055] p-7 shadow-[0_30px_100px_rgba(0,0,0,0.4)] backdrop-blur-3xl sm:p-10">

          {/* TOP REFLECTION */}
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />

          {/* CORNER GLOW */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-[80px]" />

          {/* HEADER */}
          <div className="relative mb-9">

            <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-400/20 to-blue-600/10 text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.10)]">

              {mode === "signin" ? (
                <Fingerprint size={28} />
              ) : (
                <UserRound size={28} />
              )}

            </div>

            <p className="text-[10px] font-bold tracking-[0.3em] text-cyan-400">
              {mode === "signin" ? "WELCOME BACK" : "GET STARTED"}
            </p>

            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-[36px]">
              {mode === "signin"
                ? "Welcome back."
                : "Create account."}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              {mode === "signin"
                ? "Sign in to continue to your DeepFaces workspace."
                : "Create your account and access your workspace."}
            </p>

          </div>

          {/* CONFIG WARNING */}
          {!hasSupabaseConfig && (
            <div className="mb-6 rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-200">
              Supabase is not configured. Check your .env.local file.
            </div>
          )}

          {/* AUTHENTICATION FORM */}
          <form onSubmit={handleSubmit} className="relative space-y-5">

            {/* NAME INPUT */}
            {mode === "signup" && (
              <div>

                <label className="mb-2 block text-xs font-semibold tracking-wide text-slate-300">
                  FULL NAME
                </label>

                <div className="relative">

                  <UserRound
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70"
                  />

                  <input
                    required
                    maxLength={100}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-500 hover:border-white/20 hover:bg-white/[0.07] focus:border-cyan-400/60 focus:bg-cyan-400/[0.04] focus:ring-4 focus:ring-cyan-400/10"
                  />

                </div>
              </div>
            )}

            {/* EMAIL INPUT */}
            <div>

              <label className="mb-2 block text-xs font-semibold tracking-wide text-slate-300">
                EMAIL ADDRESS
              </label>

              <div className="relative">

                <Mail
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70"
                />

                <input
                  required
                  type="email"
                  maxLength={150}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-500 hover:border-white/20 hover:bg-white/[0.07] focus:border-cyan-400/60 focus:bg-cyan-400/[0.04] focus:ring-4 focus:ring-cyan-400/10"
                />

              </div>
            </div>

            {/* PASSWORD INPUT */}
            <div>

              <label className="mb-2 block text-xs font-semibold tracking-wide text-slate-300">
                PASSWORD
              </label>

              <div className="relative">

                <LockKeyhole
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70"
                />

                <input
                  required
                  type={showPassword ? "text" : "password"}
                  minLength={6}
                  autoComplete={
                    mode === "signin"
                      ? "current-password"
                      : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] pl-12 pr-12 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-500 hover:border-white/20 hover:bg-white/[0.07] focus:border-cyan-400/60 focus:bg-cyan-400/[0.04] focus:ring-4 focus:ring-cyan-400/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-cyan-300"
                >

                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}

                </button>

              </div>
            </div>

            {/* FEEDBACK MESSAGE */}
            {message && (
              <p
                role={message.kind === "error" ? "alert" : "status"}
                className={`rounded-xl border p-3 text-sm ${
                  message.kind === "error"
                    ? "border-rose-400/20 bg-rose-400/10 text-rose-300"
                    : message.kind === "success"
                      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                      : "border-cyan-400/20 bg-cyan-400/10 text-cyan-200"
                }`}
              >
                {message.message}
              </p>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={busy || !hasSupabaseConfig}
              className="group relative flex h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-2xl border border-blue-300/30 bg-gradient-to-r from-[#2864E8] via-[#3578F6] to-[#2455D8] text-sm font-semibold text-white shadow-[0_10px_35px_rgba(37,99,235,0.25)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_15px_40px_rgba(37,99,235,0.4)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
            >

              <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/20 to-transparent opacity-70" />

              <span className="relative">
                {busy
                  ? <><LoaderCircle size={16} className="mr-2 inline animate-spin" />{mode === "signin" ? "Signing in..." : "Creating account..."}</>
                  : mode === "signin"
                    ? "Sign In"
                    : "Create Account"}
              </span>

              {!busy && (
                <ArrowRight
                  size={18}
                  className="relative transition-transform group-hover:translate-x-1"
                />
              )}

            </button>

          </form>

          {/* DIVIDER */}
          <div className="my-7 flex items-center gap-4">

            <div className="h-px flex-1 bg-white/10" />

            <span className="text-[10px] tracking-widest text-slate-500">
              OR
            </span>

            <div className="h-px flex-1 bg-white/10" />

          </div>

          {/* SWITCH SIGN IN / SIGN UP */}
          <p className="text-center text-sm text-slate-400">

            {mode === "signin"
              ? "Don't have an account?"
              : "Already have an account?"}

            {" "}

            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setMode(mode === "signin" ? "signup" : "signin");
                setShowPassword(false);
              }}
              className="font-semibold text-cyan-400 transition hover:text-cyan-200"
            >

              {mode === "signin"
                ? "Create account"
                : "Sign in"}

            </button>

          </p>

          {/* FOOTER */}
          <div className="mt-9 flex items-center justify-center gap-2 border-t border-white/[0.08] pt-6 text-xs text-slate-500">

            <ShieldCheck size={15} className="text-cyan-400" />

            Protected by Supabase Authentication

          </div>

          <p className="mt-5 text-center text-[10px] tracking-wide text-slate-600">
            © 2026 DEEPFACES. ALL RIGHTS RESERVED.
          </p>

        </div>
      </section>
    </main>
  );
}