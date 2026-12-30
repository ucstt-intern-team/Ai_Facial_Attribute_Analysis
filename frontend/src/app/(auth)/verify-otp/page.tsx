"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Fingerprint, LoaderCircle, MailCheck, RotateCw, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { dispatchDeviceNotification } from "@/lib/firebase/messaging";
import {
  AUTH_OTP_EMAIL_STORAGE_KEY,
  clearAuthOtpExpiry,
  readAuthOtpExpiry,
  startAuthOtpCountdown,
  startLoginExpiry,
} from "@/lib/login-type";

type VerificationMode = "login" | "session" | "signup";

export default function VerifyOtpPage() {
  const router = useRouter();
  const [mode, setMode] = useState<VerificationMode>("login");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const requestLocked = useRef(false);

  useEffect(() => {
    const storedExpiry = readAuthOtpExpiry();
    if (storedExpiry !== null) setExpiresAt(storedExpiry);
  }, []);

  useEffect(() => {
    if (expiresAt === null) return;
    const updateCountdown = () => setSecondsLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    updateCountdown();
    const interval = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(interval);
  }, [expiresAt]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get("mode");
    const nextMode: VerificationMode = modeParam === "session" || modeParam === "signup" ? modeParam : "login";
    setMode(nextMode);
    const storedEmail = window.sessionStorage.getItem(AUTH_OTP_EMAIL_STORAGE_KEY) || "";
    if (storedEmail) {
      setEmail(storedEmail);
      return;
    }
    if (nextMode !== "session") {
      setError("This verification request is missing. Go back to sign in and try again.");
      return;
    }

    let cancelled = false;
    setBusy(true);
    void fetch("/api/auth/otp/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose: "session" }),
      cache: "no-store",
    }).then(async (response) => {
      const result = await response.json().catch(() => ({})) as { error?: string; email?: string; expiresInSeconds?: number };
      if (!response.ok || !result.email) throw new Error(result.error || "Could not send a verification code.");
      if (cancelled) return;
      setEmail(result.email);
      window.sessionStorage.setItem(AUTH_OTP_EMAIL_STORAGE_KEY, result.email);
      if (typeof result.expiresInSeconds === "number") setExpiresAt(startAuthOtpCountdown(result.expiresInSeconds));
      setNotice("A new verification code has been sent to your email.");
    }).catch((cause) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not send a verification code.");
    }).finally(() => {
      if (!cancelled) setBusy(false);
    });

    return () => { cancelled = true; };
  }, []);

  async function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestLocked.current) return;
    if (secondsLeft === 0) {
      setError("This verification request has expired. Go back to sign in to request a new code.");
      return;
    }
    if (!email || !/^\d{6}$/.test(code)) {
      setError("Enter all six digits from the email.");
      return;
    }

    requestLocked.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      const { data: authResult, error: authError } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
      if (authError) {
        console.warn("FaceBridge email OTP was rejected:", { code: authError.code, status: authError.status, message: authError.message });
        if (/expired|invalid/i.test(authError.message) || authError.code === "otp_expired") {
          throw new Error("This code is invalid, was already used, or a newer code replaced it. Use the newest email, or request one new code and try again.");
        }
        throw authError;
      }
      if (!authResult.session || !authResult.user) {
        throw new Error("Supabase did not return a signed-in session. Request a new code and try again.");
      }

      const completeResponse = await fetch("/api/auth/otp/complete", { method: "POST", cache: "no-store" });
      const completeResult = await completeResponse.json().catch(() => ({})) as { error?: string };
      if (!completeResponse.ok) throw new Error(completeResult.error || "Could not finish email verification.");

      window.sessionStorage.removeItem(AUTH_OTP_EMAIL_STORAGE_KEY);
      clearAuthOtpExpiry();
      startLoginExpiry();
      if (mode === "login") {
        const { data: notification, error: notificationError } = await supabase.from("notifications").insert({
          user_id: authResult.user.id,
          category: "security",
          event_type: "sign_in",
          title: "New sign-in",
          message: "Your Campus Enrollment account was signed in with email, password, and an email verification code.",
          href: "/setting",
        }).select("id").single();
        if (notificationError) console.error("Could not save sign-in alert:", notificationError.message);
        else if (notification) void dispatchDeviceNotification(notification.id).catch((pushError: unknown) => console.error("Could not dispatch sign-in device alert:", pushError));
      }
      router.replace(mode === "signup" ? "/register?face-enroll=1" : "/home");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not verify the code.");
    } finally {
      setBusy(false);
      requestLocked.current = false;
    }
  }

  async function resendCode() {
    if (!email || requestLocked.current) return;
    requestLocked.current = true;
    setResending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/auth/otp/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({})) as { error?: string; email?: string; expiresInSeconds?: number };
      if (!response.ok || !result.email) throw new Error(result.error || "Could not send another code.");
      setEmail(result.email);
      setCode("");
      if (typeof result.expiresInSeconds === "number") setExpiresAt(startAuthOtpCountdown(result.expiresInSeconds));
      setNotice("A new verification code has been sent. The previous code no longer works.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send another code.");
    } finally {
      setResending(false);
      requestLocked.current = false;
    }
  }

  async function returnToSignIn() {
    window.sessionStorage.removeItem(AUTH_OTP_EMAIL_STORAGE_KEY);
    clearAuthOtpExpiry();
    try {
      await createClient().auth.signOut();
    } catch {
      // The sign-in route remains available if local session cleanup fails.
    }
    router.replace("/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050B16] px-4 py-10 text-white">
      <div className="pointer-events-none fixed -left-40 -top-40 size-[480px] rounded-full bg-blue-600/15 blur-[150px]" />
      <section className="relative w-full max-w-[470px] rounded-[28px] border border-white/10 bg-[#111b2b]/95 p-7 shadow-2xl shadow-black/30 sm:p-9">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-cyan-300/15 bg-cyan-300/10 text-cyan-300"><Fingerprint size={27} /></div>
        <p className="mt-7 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300">Campus Enrollment account security</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Check your email</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Enter the six-digit code we sent to <span className="font-semibold text-slate-200">{email || "the email address on your account"}</span>.
        </p>
        {secondsLeft !== null && (
          <p role="status" aria-live="polite" className={`mt-4 rounded-xl border px-4 py-3 text-sm ${secondsLeft === 0 ? "border-rose-300/20 bg-rose-400/10 text-rose-200" : "border-cyan-300/15 bg-cyan-300/10 text-cyan-100"}`}>
            {secondsLeft === 0 ? "Verification time expired. Go back to sign in to request a new code." : <>Time left to verify: <strong className="font-mono tabular-nums">{String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}</strong></>}
          </p>
        )}

        <form onSubmit={(event) => void submitCode(event)} className="mt-7 space-y-4">
          <label htmlFor="email-otp-code" className="block text-xs font-semibold tracking-wide text-slate-300">EMAIL VERIFICATION CODE</label>
          <input
            id="email-otp-code"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
            value={code}
            onChange={(event) => { setCode(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
            placeholder="000000"
            aria-describedby={error ? "otp-error" : undefined}
            className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] px-4 text-center font-mono text-2xl tracking-[0.45em] text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60 focus:ring-4 focus:ring-cyan-400/10"
          />
          {error && <p id="otp-error" role="alert" className="rounded-xl border border-rose-300/15 bg-rose-400/10 px-4 py-3 text-sm leading-6 text-rose-200">{error}</p>}
          {notice && <p role="status" className="rounded-xl border border-cyan-300/15 bg-cyan-300/10 px-4 py-3 text-sm leading-6 text-cyan-100">{notice}</p>}
          <button type="submit" disabled={busy || secondsLeft === 0 || !email || code.length !== 6} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-55">
            {busy ? <LoaderCircle size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
            {busy ? "Verifying…" : "Verify and continue"}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          {secondsLeft !== 0 && (
            <button type="button" onClick={() => void resendCode()} disabled={resending || busy || !email} className="inline-flex items-center gap-2 font-semibold text-cyan-300 transition hover:text-cyan-200 disabled:opacity-50">
              {resending ? <LoaderCircle size={14} className="animate-spin" /> : <RotateCw size={14} />}
              Send a new code
            </button>
          )}
          <button type="button" onClick={() => void returnToSignIn()} className="inline-flex items-center gap-1.5 text-slate-400 transition hover:text-white"><ArrowLeft size={14} /> Back to sign in</button>
        </div>

        <div className="mt-7 flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 text-xs leading-5 text-slate-400">
          <MailCheck size={16} className="mt-0.5 shrink-0 text-cyan-300" />
          <p>This verification request stays open for 10 minutes. Codes can be used once. If you request another code, use the newest email because an older code may stop working.</p>
        </div>
      </section>
    </main>
  );
}
