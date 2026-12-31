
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

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FaceEnrollment from "@/app/(workspace)/_components/face-enrollment";
import FaceSignIn from "@/components/auth/face-sign-in";
import type { ToastMessage } from "@/types";
import {
  createClient,
  hasSupabaseConfig,
} from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import { getAuthEmailDeliveryErrorMessage } from "@/lib/auth-email-delivery-error";
import { EMAIL_HTML_PATTERN, EMAIL_PATTERN, getPasswordError, PASSWORD_HTML_PATTERN } from "@/lib/auth-validation";
import { AUTH_OTP_EMAIL_STORAGE_KEY, startAuthOtpCountdown } from "@/lib/login-type";
import { AppMark } from "@/components/ui";
import StudentRegistrationFields from "@/components/auth/student-registration-fields";
import { validateRegistrationDetails, validateStudentFields, type StudentRegistrationDetails } from "@/lib/student-record-validation";

export default function AuthScreen({ initialMode = "signin" }: { initialMode?: "signin" | "signup" }) {
  const router = useRouter();
  const mode = initialMode;
  const [name, setName] = useState("");
  const [studentDetails, setStudentDetails] = useState<StudentRegistrationDetails>({
    major: "", academic_year: "", roll_no: "", gender: "",
  });
  const [studentTouched, setStudentTouched] = useState<Partial<Record<keyof StudentRegistrationDetails | "name", boolean>>>({});
  const [studentSubmitted, setStudentSubmitted] = useState(false);
  const studentErrors = validateRegistrationDetails(studentDetails);
  const nameError = validateStudentFields({ name, academic_year: "", roll_no: "" }).name;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const authActionLocked = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false, confirmPassword: false });
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const [loginMethod, setLoginMethod] = useState<"password" | "face">("password");
  const [showFaceEnrollment, setShowFaceEnrollment] = useState(false);

  const emailError = touched.email && !EMAIL_PATTERN.test(email.trim())
    ? "Enter a valid email address, such as name@example.com."
    : "";
  const passwordError = touched.password
    ? mode === "signup"
      ? getPasswordError(password) || ""
      : !password
        ? "Enter your password."
        : password.length < 6
          ? "Password must be at least 6 characters."
          : ""
    : "";
  const confirmPasswordError = touched.confirmPassword
    ? !confirmPassword
      ? "Confirm your password."
      : confirmPassword !== password
        ? "Passwords do not match."
        : ""
    : "";

  useEffect(() => {
    if (mode !== "signup" || !hasSupabaseConfig) return;
    const resumeEnrollment = new URLSearchParams(window.location.search).get("face-enroll") === "1";
    if (!resumeEnrollment) return;

    const supabase = createClient();
    let mounted = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted && nextSession) {
        setMessage(null);
        setShowFaceEnrollment(true);
      }
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (mounted && data.session) setShowFaceEnrollment(true);
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [mode]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (authActionLocked.current) return;
    if (!hasSupabaseConfig) return;

    if (mode === "signup") {
      setStudentSubmitted(true);
      const errors = { name: nameError, ...studentErrors };
      const first = (["name", "major", "academic_year", "roll_no", "gender"] as const).find((field) => errors[field]);
      if (first) {
        (event.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
        return;
      }
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setTouched((current) => ({ ...current, email: true }));
      return;
    }
    if (mode === "signup" && getPasswordError(password)) {
      setTouched((current) => ({ ...current, password: true }));
      return;
    }
    if (mode === "signin" && (!password || password.length < 6)) {
      setTouched((current) => ({ ...current, password: true }));
      return;
    }
    if (mode === "signup" && password !== confirmPassword) {
      setTouched((current) => ({ ...current, confirmPassword: true }));
      return;
    }

    authActionLocked.current = true;
    setBusy(true);
    setMessage(null);

    try {
      const supabase = createClient();

      if (mode === "signin") {
        const response = await fetch("/api/auth/otp/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ purpose: "login", email: normalizedEmail, password }),
          cache: "no-store",
        });
        const result = await response.json().catch(() => ({})) as { error?: string; email?: string; expiresInSeconds?: number };
        if (!response.ok || !result.email) {
          if (response.status === 401 && result.error === "Email or password is incorrect.") {
            void fetch("/api/auth/login-attempt", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: normalizedEmail }),
            }).catch((reportError) => console.error("Could not report the failed sign-in attempt:", reportError));
          }
          throw new Error(result.error || "Could not send a verification code.");
        }
        window.sessionStorage.setItem(AUTH_OTP_EMAIL_STORAGE_KEY, result.email);
        if (typeof result.expiresInSeconds === "number") startAuthOtpCountdown(result.expiresInSeconds);
        router.replace("/verify-otp?mode=login");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              name: name.trim(),
              major: studentDetails.major,
              academic_year: studentDetails.academic_year,
              roll_no: studentDetails.roll_no,
              gender: studentDetails.gender,
            },
            emailRedirectTo: `${window.location.origin}/register?face-enroll=1`,
          },
        });

        if (error) throw error;

        if (!data.user?.id) throw new Error("The student account was created without a profile. Try again.");
        const otpResponse = await fetch("/api/auth/otp/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ purpose: "signup", user_id: data.user.id, email: normalizedEmail }),
          cache: "no-store",
        });
        const otpResult = await otpResponse.json().catch(() => ({})) as { error?: string; email?: string; expiresInSeconds?: number };
        if (!otpResponse.ok || !otpResult.email) throw new Error(otpResult.error || "Could not prepare email verification.");
        window.sessionStorage.setItem(AUTH_OTP_EMAIL_STORAGE_KEY, otpResult.email);
        if (typeof otpResult.expiresInSeconds === "number") startAuthOtpCountdown(otpResult.expiresInSeconds);
        router.replace("/verify-otp?mode=signup");
      }
    } catch (error) {
      setMessage({
        kind: "error",
        message: getAuthEmailDeliveryErrorMessage(error, getErrorMessage(error)),
      });
    } finally {
      setBusy(false);
      authActionLocked.current = false;
    }
  }

  async function handleForgotPassword() {
    const normalizedEmail = email.trim().toLowerCase();
    setTouched((current) => ({ ...current, email: true }));
    setMessage(null);
    if (!EMAIL_PATTERN.test(normalizedEmail)) return;
    if (!hasSupabaseConfig) return;
    if (authActionLocked.current) return;

    authActionLocked.current = true;
    setBusy(true);
    try {
      const supabase = createClient();
      const redirectUrl = new URL("/auth/confirm", window.location.origin);
      redirectUrl.searchParams.set("next", "/reset-password");
      redirectUrl.searchParams.set("type", "recovery");
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: redirectUrl.toString(),
      });
      if (error) throw error;
      setMessage({
        kind: "info",
        message: "If an account exists for that email, a password reset link is on its way.",
      });
    } catch (error) {
      setMessage({ kind: "error", message: getErrorMessage(error) });
    } finally {
      setBusy(false);
      authActionLocked.current = false;
    }
  }

  if (mode === "signup" && showFaceEnrollment) {
    return (
      <main className="min-h-screen bg-[#f4f7fb] px-4 py-8 sm:px-7 sm:py-10">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:px-7">
            <div className="flex items-center gap-3"><AppMark /><div><p className="text-sm font-bold text-slate-900">SSRS</p><p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.15em] text-slate-500">Student account · Face enrollment</p></div></div>
            <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[10px] font-semibold text-blue-800">Step 2 of 3</span>
          </div>
          {message && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{message.message}</div>}
          <FaceEnrollment enrolledAt={null} onEnrolled={() => router.replace("/home")} />
          <div className="mx-auto mt-5 flex max-w-[1080px] flex-col items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-slate-900">Set up your face profile later</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">You can enroll your face from the workspace when you are ready.</p>
            </div>
            <button type="button" disabled={busy} onClick={() => router.replace("/home")} className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-50">
              Skip for now
            </button>
          </div>
        </div>
      </main>
    );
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
          style={{ backgroundImage: "url('/ssrs-campus.png')" }}
        />

        {/* IMAGE OVERLAYS */}
        <div className="absolute inset-0 bg-[#050B16]/20" />

        <div className="absolute inset-0 bg-gradient-to-t from-[#050B16]/95 via-[#050B16]/10 to-[#050B16]/50" />

        <div className="absolute inset-0 bg-gradient-to-r from-[#050B16]/30 to-transparent" />

        {/* BRAND */}
        <div className="absolute left-8 top-8 z-20 flex items-center gap-3 sm:left-12 sm:top-10">

          <AppMark />

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              SSRS<span className="text-cyan-400">.</span>
            </h1>

            <p className="mt-0.5 text-[9px] tracking-[0.28em] text-slate-400">
              SMART STUDENT REGISTRATION SYSTEM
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
                ? "Sign in with your email and password or verify your enrolled face with the camera."
                : "Create your account, enroll your face, then verify your email to finish setting up access."}
            </p>

          </div>

          {/* CONFIG WARNING */}
          {!hasSupabaseConfig && (
            <div className="mb-6 rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-200">
              Supabase is not configured. Check your .env file.
            </div>
          )}

          {mode === "signin" && <div role="tablist" aria-label="Sign-in method" className="relative mb-5 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
            <button type="button" role="tab" aria-selected={loginMethod === "password"} onClick={() => setLoginMethod("password")} className={`h-10 rounded-lg text-xs font-semibold transition ${loginMethod === "password" ? "bg-white/10 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>Email &amp; password</button>
            <button type="button" role="tab" aria-selected={loginMethod === "face"} onClick={() => setLoginMethod("face")} className={`h-10 rounded-lg text-xs font-semibold transition ${loginMethod === "face" ? "bg-white/10 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>Face verification</button>
          </div>}

          {/* AUTHENTICATION FORM */}
          {mode === "signin" && loginMethod === "face" ? (
            <FaceSignIn onAuthenticated={() => router.replace("/home")} onUsePassword={() => setLoginMethod("password")} />
          ) : (
          <form noValidate onSubmit={handleSubmit} className="relative space-y-5">

            {/* NAME INPUT */}
            {mode === "signup" && (
              <div>

                <label htmlFor="signup-name" className="mb-2 block text-xs font-semibold tracking-wide text-slate-300">
                  USERNAME
                </label>

                <div className="relative">

                  <UserRound
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70"
                  />

                  <input
                    id="signup-name"
                    name="name"
                    required
                    maxLength={100}
                    autoComplete="username"
                    aria-invalid={Boolean((studentSubmitted || studentTouched.name) && nameError)}
                    aria-describedby={(studentSubmitted || studentTouched.name) && nameError ? "signup-name-error" : undefined}
                    onBlur={() => setStudentTouched((current) => ({ ...current, name: true }))}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter username without spaces"
                    className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-500 hover:border-white/20 hover:bg-white/[0.07] focus:border-cyan-400/60 focus:bg-cyan-400/[0.04] focus:ring-4 focus:ring-cyan-400/10"
                  />

                </div>
                {(studentSubmitted || studentTouched.name) && nameError && <p id="signup-name-error" role="alert" className="mt-1 text-xs text-rose-300">{nameError}</p>}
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
                    pattern={EMAIL_HTML_PATTERN}
                  maxLength={150}
                  autoComplete="email"
                  value={email}
                  onBlur={() => setTouched((current) => ({ ...current, email: true }))}
                  onChange={(e) => { setEmail(e.target.value); setMessage(null); }}
                  placeholder="name@example.com"
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? "auth-email-error" : undefined}
                  className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-500 hover:border-white/20 hover:bg-white/[0.07] focus:border-cyan-400/60 focus:bg-cyan-400/[0.04] focus:ring-4 focus:ring-cyan-400/10"
                />

              </div>
              {emailError && <p id="auth-email-error" role="alert" className="mt-1.5 text-xs text-rose-300">{emailError}</p>}
            </div>

            {mode === "signup" && (
              <StudentRegistrationFields
                values={studentDetails}
                errors={Object.fromEntries(Object.entries(studentErrors).filter(([field]) => studentSubmitted || studentTouched[field as keyof StudentRegistrationDetails]))}
                onChange={(field, value) => setStudentDetails((current) => ({ ...current, [field]: value }))}
                onBlur={(field) => setStudentTouched((current) => ({ ...current, [field]: true }))}
              />
            )}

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
                  maxLength={mode === "signup" ? 12 : 128}
                  pattern={mode === "signup" ? PASSWORD_HTML_PATTERN : undefined}
                  autoComplete={
                    mode === "signin"
                      ? "current-password"
                      : "new-password"
                  }
                  value={password}
                  onBlur={() => setTouched((current) => ({ ...current, password: true }))}
                  onChange={(e) => { setPassword(e.target.value); setMessage(null); }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "auth-password-error" : mode === "signup" ? "auth-password-hint" : undefined}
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
              {passwordError
                ? <p id="auth-password-error" role="alert" className="mt-1.5 text-xs text-rose-300">{passwordError}</p>
                : mode === "signup"
                  ? <p id="auth-password-hint" className="mt-1.5 text-xs text-slate-400">6–12 characters with uppercase, lowercase, a number, and a special character.</p>
                  : null}

              {mode === "signup" ? (
                <div className="mt-4">
                  <label className="mb-2 block text-xs font-semibold tracking-wide text-slate-300" htmlFor="confirm-password">CONFIRM PASSWORD</label>
                  <div className="relative">
                    <LockKeyhole size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70" />
                    <input
                      id="confirm-password"
                      required
                      type={showConfirmPassword ? "text" : "password"}
                      maxLength={12}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onBlur={() => setTouched((current) => ({ ...current, confirmPassword: true }))}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Re-enter your password"
                      aria-invalid={Boolean(confirmPasswordError)}
                      aria-describedby={confirmPasswordError ? "auth-confirm-password-error" : undefined}
                      className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] pl-12 pr-12 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-500 hover:border-white/20 hover:bg-white/[0.07] focus:border-cyan-400/60 focus:bg-cyan-400/[0.04] focus:ring-4 focus:ring-cyan-400/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((current) => !current)}
                      aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-cyan-300"
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {confirmPasswordError && <p id="auth-confirm-password-error" role="alert" className="mt-1.5 text-xs text-rose-300">{confirmPasswordError}</p>}
                </div>
              ) : (
                <button type="button" onClick={() => void handleForgotPassword()} disabled={busy} className="mt-3 text-xs font-semibold text-cyan-300 transition hover:text-cyan-100 disabled:opacity-50">Forgot password?</button>
              )}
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
          )}

          {/* DIVIDER */}
          {mode === "signup" && <div className="my-7 flex items-center gap-4">

            <div className="h-px flex-1 bg-white/10" />

            <span className="text-[10px] tracking-widest text-slate-500">
              OR
            </span>

            <div className="h-px flex-1 bg-white/10" />

          </div>}

          {/* SWITCH SIGN IN / SIGN UP */}
          <p className="text-center text-sm text-slate-400">

            {mode === "signin"
              ? "Don't have an account?"
              : "Already have an account?"}

            {" "}

            <Link
              href={mode === "signin" ? "/register" : "/login"}
              className="font-semibold text-cyan-400 transition hover:text-cyan-200"
            >
              {mode === "signin" ? "Create account" : "Sign in"}
            </Link>

          </p>

          {mode === "signin" && (
            <p className="mt-4 text-center text-sm text-slate-400">
              Need registration help?{" "}
              <Link href="/contact-student-affairs" className="font-semibold text-cyan-400 hover:text-cyan-200">
                Contact Student Affairs
              </Link>
            </p>
          )}

          {/* FOOTER */}
          <div className="mt-9 flex items-center justify-center gap-2 border-t border-white/[0.08] pt-6 text-xs text-slate-500">

            <ShieldCheck size={15} className="text-cyan-400" />

            Protected by Supabase Authentication

          </div>

          <p className="mt-5 text-center text-[10px] tracking-wide text-slate-600">
            © 2026 CAMPUS ENROLLMENT. ALL RIGHTS RESERVED.
          </p>

        </div>
      </section>
    </main>
  );
}
