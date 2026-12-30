"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Eye, EyeOff, Fingerprint, LockKeyhole, LoaderCircle } from "lucide-react";
import { createClient, hasSupabaseConfig } from "@/lib/supabase/client";
import { getPasswordError, PASSWORD_HTML_PATTERN } from "@/lib/auth-validation";
import { getErrorMessage } from "@/lib/utils";
import { dispatchDeviceNotification } from "@/lib/firebase/messaging";

export default function ResetPasswordScreen() {
  const [ready, setReady] = useState(false);
  const [isInvitation, setIsInvitation] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const passwordError = passwordTouched ? getPasswordError(password) : null;
  const confirmError = confirmTouched
    ? !confirmPassword
      ? "Confirm your password."
      : confirmPassword !== password
        ? "Passwords do not match."
        : null
    : null;

  useEffect(() => {
    if (!hasSupabaseConfig) {
      setMessage("Supabase is not configured. Check your .env file.");
      setChecking(false);
      return;
    }

    const url = new URL(window.location.href);
    const inviteFlow = url.searchParams.get("flow") === "invite";
    setIsInvitation(inviteFlow);
    if (url.searchParams.has("error")) {
      setMessage(inviteFlow
        ? "This invitation link is invalid or has expired. Ask Student Affairs to send a new invitation."
        : "That password reset link is invalid or expired. Request a new one from the login page.");
      setChecking(false);
      return;
    }

    const supabase = createClient();
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session) {
        setReady(true);
        setMessage("");
        setChecking(false);
      }
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMessage(inviteFlow
        ? "Could not validate this invitation. Ask Student Affairs to resend the invitation."
        : "Could not validate the reset link. Request a new one from the login page.");
      else if (data.session) setReady(true);
      else setMessage(inviteFlow
        ? "This invitation link is invalid or expired. Ask Student Affairs to resend the invitation."
        : "That password reset link is invalid or expired. Request a new one from the login page.");
      setChecking(false);
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordTouched(true);
    setConfirmTouched(true);
    setMessage("");

    const validationError = getPasswordError(password);
    if (validationError) return;
    if (password !== confirmPassword) return;

    setBusy(true);
    try {
      const supabase = createClient();
      const { data: updateData, error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      if (updateData.user) {
        try {
          const { data: notification, error: notificationError } = await supabase.from("notifications").insert({
            user_id: updateData.user.id,
            category: "security",
            event_type: isInvitation ? "password_setup_completed" : "password_reset_completed",
            title: isInvitation ? "Password set up" : "Password reset completed",
            message: isInvitation ? "Your Campus Enrollment password was set up." : "Your Campus Enrollment password was successfully changed.",
            href: "/setting",
          }).select("id").single();
          if (notificationError) console.error("Could not save password reset alert:", notificationError.message);
          else if (notification) void dispatchDeviceNotification(notification.id).catch((pushError: unknown) => console.error("Could not dispatch password device alert:", pushError));
        } catch (notificationError) {
          console.error("Could not save password reset alert:", notificationError);
        }
      }
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      setSuccess(true);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050B16] px-4 py-10 text-white">
      <section className="relative w-full max-w-[460px] overflow-hidden rounded-[30px] border border-white/10 bg-white/[0.055] p-7 shadow-[0_30px_100px_rgba(0,0,0,0.4)] backdrop-blur-3xl sm:p-10">
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />
        <div className="flex size-12 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-300"><Fingerprint size={23} /></div>
        <p className="mt-6 text-[10px] font-bold tracking-[0.25em] text-cyan-400">{isInvitation ? "WELCOME TO CAMPUS ENROLLMENT" : "ACCOUNT RECOVERY"}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{isInvitation ? "Create your password" : "Set a new password"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">Choose 6–12 characters with uppercase and lowercase letters, a number, and a special character. You can generate a suggestion below.</p>

        {checking ? (
          <div className="mt-7 flex items-center gap-2 text-sm text-slate-300"><LoaderCircle size={16} className="animate-spin" /> Checking your secure {isInvitation ? "invitation" : "reset"} link…</div>
        ) : success ? (
          <div role="status" className="mt-7 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm leading-6 text-emerald-200">
            {isInvitation ? "Your password is ready." : "Password updated."} You can now <Link className="font-semibold underline underline-offset-2" href="/login">sign in</Link> with it.
          </div>
        ) : ready ? (
          <form noValidate onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.06] p-3.5">
              <button
                type="button"
                onClick={() => {
                  const suggestion = generateStrongPassword();
                  setPassword(suggestion);
                  setConfirmPassword(suggestion);
                  setShowPassword(true);
                  setPasswordTouched(true);
                  setConfirmTouched(true);
                }}
                className="text-sm font-semibold text-cyan-200 transition hover:text-white"
              >
                Suggest a strong password
              </button>
              <p className="mt-1 text-xs leading-5 text-slate-400">Generated in your browser. It is not sent by email; save it somewhere safe.</p>
            </div>
            <PasswordField
              id="new-password"
              label="NEW PASSWORD"
              value={password}
              onChange={setPassword}
              onBlur={() => setPasswordTouched(true)}
              error={passwordError}
              visible={showPassword}
              onToggleVisible={() => setShowPassword((current) => !current)}
            />
            <PasswordField
              id="confirm-new-password"
              label="CONFIRM PASSWORD"
              value={confirmPassword}
              onChange={setConfirmPassword}
              onBlur={() => setConfirmTouched(true)}
              error={confirmError}
              visible={showConfirm}
              onToggleVisible={() => setShowConfirm((current) => !current)}
            />
            {message && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-300">{message}</p>}
            <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60">
              {busy && <LoaderCircle size={16} className="animate-spin" />}{busy ? "Updating password…" : "Update password"}
            </button>
          </form>
        ) : (
          <div className="mt-7 space-y-4">
            <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm leading-6 text-rose-200">{message || "The reset link could not be verified."}</p>
            <Link href="/login" className="block text-center text-sm font-semibold text-cyan-300 transition hover:text-cyan-100">Return to sign in</Link>
          </div>
        )}
      </section>
    </main>
  );
}

function generateStrongPassword() {
  const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lowercase = "abcdefghijkmnopqrstuvwxyz";
  const numbers = "23456789";
  const symbols = "!@#$%&*+-_";
  const allCharacters = uppercase + lowercase + numbers + symbols;

  function randomIndex(max: number) {
    const range = 0x1_0000_0000;
    const limit = Math.floor(range / max) * max;
    const value = new Uint32Array(1);
    do {
      crypto.getRandomValues(value);
    } while (value[0] >= limit);
    return value[0] % max;
  }

  const pick = (characters: string) => characters[randomIndex(characters.length)];
  const password = [pick(uppercase), pick(lowercase), pick(numbers), pick(symbols)];
  while (password.length < 12) password.push(pick(allCharacters));

  for (let index = password.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    [password[index], password[swapIndex]] = [password[swapIndex], password[index]];
  }

  return password.join("");
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  visible,
  onToggleVisible,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error: string | null;
  visible: boolean;
  onToggleVisible: () => void;
}) {
  const errorId = `${id}-error`;
  return (
    <label className="block" htmlFor={id}>
      <span className="mb-2 block text-xs font-semibold tracking-wide text-slate-300">{label}</span>
      <span className="relative block">
        <LockKeyhole size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70" />
        <input
          id={id}
          required
          type={visible ? "text" : "password"}
          minLength={6}
          maxLength={12}
          pattern={PASSWORD_HTML_PATTERN}
          autoComplete="new-password"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.045] pl-11 pr-12 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/60 focus:ring-4 focus:ring-cyan-400/10"
        />
        <button type="button" onClick={onToggleVisible} aria-label={visible ? "Hide password" : "Show password"} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300">{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </span>
      {error && <span id={errorId} role="alert" className="mt-1.5 block text-xs text-rose-300">{error}</span>}
    </label>
  );
}
