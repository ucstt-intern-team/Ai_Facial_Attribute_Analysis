"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { ArrowRight, Fingerprint, LoaderCircle, MailCheck } from "lucide-react";
import { AppMark } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export default function ConfirmEmailLink({
  tokenHash,
  type,
  nextPath,
}: {
  tokenHash: string;
  type: EmailOtpType | null;
  nextPath: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [checkingSession, setCheckingSession] = useState(!tokenHash);
  const [preverifiedType, setPreverifiedType] = useState<EmailOtpType | null>(null);
  const isInvite = (type ?? preverifiedType) === "invite" || nextPath.includes("flow=invite");
  const isValidLink = Boolean((tokenHash && type) || preverifiedType);

  useEffect(() => {
    if (tokenHash) return;

    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    const fragmentType = hash.get("type");
    const accessToken = hash.get("access_token") ?? "";
    const refreshToken = hash.get("refresh_token") ?? "";
    const hasImplicitSession = Boolean(accessToken && refreshToken);
    const code = url.searchParams.get("code") ?? "";
    const hasPkceCode = Boolean(code);
    const candidateType = fragmentType
      ?? url.searchParams.get("type")
      ?? (nextPath.includes("flow=invite") ? "invite" : nextPath.startsWith("/reset-password") ? "recovery" : "");
    if ((!hasImplicitSession && !hasPkceCode) || (candidateType !== "invite" && candidateType !== "recovery")) {
      setCheckingSession(false);
      return;
    }

    let active = true;
    const supabase = createClient();
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && session && (event === "SIGNED_IN" || event === "PASSWORD_RECOVERY")) {
        setPreverifiedType(candidateType as EmailOtpType);
        setCheckingSession(false);
      }
    });

    void (async () => {
      try {
        let { data, error } = await supabase.auth.getSession();
        if (!active) return;

        if ((!data.session || error) && hasPkceCode) {
          const exchanged = await supabase.auth.exchangeCodeForSession(code);
          data = exchanged.data;
          error = exchanged.error;
          if (!data.session || error) {
            // The browser client can process the PKCE code during startup. Recheck
            // in case that automatic exchange won the race with this handler.
            const current = await supabase.auth.getSession();
            data = current.data;
            error = current.error;
          }
        } else if ((!data.session || error) && hasImplicitSession) {
          const restored = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          data = restored.data;
          error = restored.error;
        }

        if (!active) return;
        if (data.session && !error) setPreverifiedType(candidateType as EmailOtpType);
        else setMessage("This link has expired or was already used. Ask for a new link and try again.");
      } catch {
        if (active) setMessage("We could not verify this link right now. Ask for a new link and try again.");
      } finally {
        if (active) setCheckingSession(false);
      }
    })();

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [tokenHash, nextPath]);

  async function confirmLink() {
    if (!isValidLink || busy) return;
    if (preverifiedType) {
      router.replace(nextPath);
      router.refresh();
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenHash, type }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error || "We could not verify this link.");
      router.replace(nextPath);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We could not verify this link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050B16] px-4 py-10 text-white">
      <section className="relative w-full max-w-[460px] overflow-hidden rounded-[30px] border border-white/10 bg-white/[0.055] p-7 shadow-[0_30px_100px_rgba(0,0,0,0.4)] backdrop-blur-3xl sm:p-10">
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />
        <AppMark />
        <div className="mt-6 flex size-12 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-300">
          {isValidLink ? <MailCheck size={23} /> : <Fingerprint size={23} />}
        </div>
        <p className="mt-6 text-[10px] font-bold tracking-[0.25em] text-cyan-400">CAMPUS ENROLLMENT ACCOUNT</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {isInvite ? "Accept your invitation" : "Confirm password reset"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          {isInvite
            ? "Continue to verify this invitation and create your Campus Enrollment password."
            : "Continue to verify this request and choose a new password."}
        </p>

        {checkingSession ? (
          <div role="status" aria-busy="true" className="mt-7 flex items-center gap-2 text-sm text-slate-300"><LoaderCircle size={16} className="animate-spin" /> Checking your secure link…</div>
        ) : !isValidLink ? (
          <div className="mt-7 space-y-4">
            <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm leading-6 text-rose-200">This email link is incomplete or invalid. Ask for a new one.</p>
            <Link href="/login" className="block text-center text-sm font-semibold text-cyan-300 transition hover:text-cyan-100">Return to sign in</Link>
          </div>
        ) : (
          <div className="mt-7 space-y-4">
            {message && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm leading-6 text-rose-200">{message}</p>}
            <button type="button" onClick={() => void confirmLink()} disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60">
              {busy ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRight size={16} />}
              {busy ? "Verifying link…" : preverifiedType ? (isInvite ? "Continue to password setup" : "Continue to password reset") : isInvite ? "Accept invitation" : "Continue to password reset"}
            </button>
            <p className="text-center text-xs leading-5 text-slate-500">The link is checked only after you press the button.</p>
          </div>
        )}
      </section>
    </main>
  );
}
