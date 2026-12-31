"use client";

import Link from "next/link";
import { ArrowLeft, Mail, Send } from "lucide-react";
import { useState, type FormEvent } from "react";

export default function ContactStudentAffairs({ contactEmail }: { contactEmail: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("Registration help");
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(false);
  const configured = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || !name.trim() || !email.trim() || !message.trim()) return;
    const subject = `SSRS: ${reason}`;
    const body = `Name: ${name.trim()}\nEmail: ${email.trim()}\nReason: ${reason}\n\n${message.trim()}`;
    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  }

  const inputClass = "w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25";
  return (
    <main className="min-h-screen bg-[#07111e] px-4 py-10 text-slate-100 sm:px-6">
      <section className="mx-auto max-w-xl rounded-3xl border border-slate-700 bg-[#142131] p-6 shadow-xl sm:p-9">
        <Link href="/login" className="inline-flex items-center gap-2 text-sm text-cyan-300 hover:text-cyan-100">
          <ArrowLeft size={16} /> Back to sign in
        </Link>
        <div className="mt-7 flex size-12 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300"><Mail size={22} /></div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">SSRS support</p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Contact Student Affairs</h1>
        <p className="mt-2 text-sm leading-6 text-slate-300">Get help with registration or a correction to your student details. You can also <Link href="/register" className="text-cyan-300 underline">create an account</Link> if you are ready to register.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Full name</span>
            <input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoComplete="name" />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Email address</span>
            <input required type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} autoComplete="email" />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass}>
              <option>Registration help</option>
              <option>Correct student details</option>
              <option>Existing account help</option>
              <option>Other question</option>
            </select>
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Message</span>
            <textarea required maxLength={2000} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe what you need help with." className={inputClass} />
          </label>
          {!configured && <p role="status" className="rounded-xl bg-amber-400/10 p-3 text-sm text-amber-200">The Student Affairs contact email has not been configured yet.</p>}
          <button disabled={!configured} type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
            <Send size={16} /> Open email draft
          </button>
          {opened && <p role="status" className="text-sm text-slate-300">Your email app should open with the draft. Review and send it there.</p>}
        </form>
      </section>
    </main>
  );
}
