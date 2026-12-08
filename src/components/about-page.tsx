"use client";

import { Fingerprint, ScanFace, ShieldCheck, UsersRound } from "lucide-react";

const principles = [
  {
    icon: ScanFace,
    title: "Face verification",
    description: "Guided face enrollment and camera based verification help people confirm their identity during sign in.",
  },
  {
    icon: UsersRound,
    title: "Identity management",
    description: "Admins manage identity records and access roles from one shared registry.",
  },
  {
    icon: ShieldCheck,
    title: "Security awareness",
    description: "In app alerts keep people informed about account sign ins, profile changes, and workspace activity.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <section className="relative overflow-hidden rounded-[28px] bg-[#10243a] p-7 text-white shadow-sm sm:p-10">
        <div aria-hidden="true" className="absolute -right-10 -top-16 size-72 rounded-full border border-blue-300/10" />
        <div aria-hidden="true" className="absolute -right-1 top-[-2.5rem] size-52 rounded-full border border-dashed border-blue-300/15" />
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-300">About DeepFaces</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">A workspace for identity and face verification.</h2>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">DeepFaces is a face intelligence and identity management platform built to organize identities, support face based sign in, and keep account activity visible to the people who need it.</p>
        <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-[11px] font-medium text-slate-200"><Fingerprint size={14} className="text-blue-300" /> Identity platform · Project overview</div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {principles.map(({ icon: Icon, title, description }, index) => (
          <article key={title} className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between"><span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Icon size={19} /></span><span className="font-mono text-[10px] tracking-[0.14em] text-slate-400">0{index + 1}</span></div>
            <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-2 text-xs leading-5 text-slate-600">{description}</p>
          </article>
        ))}
      </section>

      <section className="rounded-[22px] border border-slate-200 bg-white p-5 sm:p-7">
        <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700">Purpose</p><h3 className="mt-2 text-lg font-semibold tracking-tight text-slate-900">Make identity checks clear and manageable.</h3><p className="mt-2 max-w-3xl text-xs leading-5 text-slate-600">The platform brings identity records, face enrollment, recognition workflows, role based access, and short lived security notifications into one dashboard. Face data is sensitive, so enrollment and verification should be used only with the person’s consent and appropriate safeguards.</p>
        <div className="mt-5 flex flex-wrap gap-2">{["Next.js", "React", "TypeScript", "Tailwind CSS", "Python", "DeepFace", "Supabase"].map((technology) => <span key={technology} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] font-medium text-slate-600">{technology}</span>)}</div>
      </section>
    </div>
  );
}
