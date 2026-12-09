import { Fingerprint, ScanFace, ShieldCheck, UsersRound } from "lucide-react";

const systemAreas = [
  {
    icon: Fingerprint,
    title: "Personal workspace and overview",
    body: "The home page gives each signed-in person a quick view of their workspace, face enrollment status, and recent alerts. Administrators also see a summary of the identity directory so they can move to the records and actions they manage.",
  },
  {
    icon: ScanFace,
    title: "Face enrollment and sign-in",
    body: "People can enroll a face profile with guided camera steps, then choose email and password or face verification when they sign in. The face check compares a fresh camera sample with the enrolled profile and uses a simple live-camera challenge to make basic photo replay harder. Lighting, camera quality, and pose can affect a result, so the screen gives people a chance to try again or use the password option.",
  },
  {
    icon: UsersRound,
    title: "Identity and access management",
    body: "The identity registry gives administrators one place to review account names, email addresses, and access roles. Role-based access controls which workspace tools are available: administrators can manage directory records and workspace activity, while regular users see the features intended for their own account.",
  },
  {
    icon: ShieldCheck,
    title: "Account and workspace alerts",
    body: "The notification center records events such as failed sign-in attempts, sign-outs, profile or face-profile updates, and important changes made in the identity directory. Users see security alerts for their own account. Administrators can also review workspace alerts, which helps the team understand what changed and when. Notifications are retained for 15 days in this project.",
  },
  {
    icon: ScanFace,
    title: "Face analysis",
    body: "The Recognition page can analyze a camera capture or uploaded image and show model estimates such as face confidence, estimated age, and likely expression. These are machine-generated estimates, can be wrong, and should not be treated as a person’s confirmed identity or personal truth.",
  },
  {
    icon: Fingerprint,
    title: "Profile and account settings",
    body: "People can manage supported profile details, such as their display name and profile picture, and review account options. Authentication and password management are handled by Supabase Auth, while the workspace uses the signed-in account to decide which tools are available.",
  },
];

export default function AboutPageRoute() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <section className="relative overflow-hidden rounded-[28px] bg-[#10243a] p-7 text-white shadow-sm sm:p-10">
        <div aria-hidden="true" className="absolute -right-10 -top-16 size-72 rounded-full border border-blue-300/10" />
        <div aria-hidden="true" className="absolute -right-1 top-[-2.5rem] size-52 rounded-full border border-dashed border-blue-300/15" />
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-300">About DeepFaces</p>
        <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">One clear place to manage identity and face verification.</h2>
        <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-200">
          DeepFaces is a web application project that brings account identity, face-based sign-in, and workspace activity together. It is designed to make these tasks easier to follow: people can manage their own account, and authorized administrators can manage directory access from a shared dashboard.
        </p>
        <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-[11px] font-medium text-slate-200"><Fingerprint size={14} className="text-blue-300" /> Identity platform · Project overview</div>
      </section>

      <section className="rounded-[22px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-8">
        <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Fingerprint size={19} /></span><div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">Why we built it</p><h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">A practical identity workflow for a shared team.</h3></div></div>
        <div className="mt-5 max-w-4xl space-y-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
          <p>In many systems, identity records, sign-in checks, and security events are scattered across different screens. DeepFaces puts those parts into one workspace so a person can understand their account status, while an administrator can see and manage the identities they are responsible for.</p>
          <p>The project demonstrates how a modern web interface can work with a Python face-processing service and a hosted authentication and database platform. It is intended as a learning and demonstration system, so the interface aims to explain what is happening and provide a familiar sign-in alternative when a face check cannot be completed.</p>
        </div>
      </section>

      <section className="space-y-4">
        <div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">How the workspace helps</p><h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">The main parts of the system</h3></div>
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {systemAreas.map(({ icon: Icon, title, body }) => (
            <article key={title} className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
              <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Icon size={19} /></span>
              <h4 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h4>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-[22px] border border-amber-200 bg-amber-50 p-6 dark:border-amber-900/70 dark:bg-amber-950/30 sm:p-8">
        <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-white text-amber-700 dark:bg-amber-950 dark:text-amber-300"><ShieldCheck size={19} /></span><h3 className="text-lg font-semibold text-amber-950 dark:text-amber-100">Privacy and responsible use</h3></div>
        <p className="mt-4 max-w-4xl text-sm leading-7 text-amber-950/80 dark:text-amber-100/80">A face profile is sensitive information. Enroll only with the person’s knowledge and consent, limit access to authorized accounts, and protect the database and service credentials. Face verification can make mistakes when images are unclear or conditions change; it should not be treated as proof of identity on its own or as a replacement for appropriate human review in high-impact decisions.</p>
      </section>

      <section className="rounded-[22px] border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900 sm:p-8">
        <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Fingerprint size={19} /></span><div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">Built with</p><h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">Tools used in this project</h3></div></div>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">The user interface is built with Next.js, React, TypeScript, and Tailwind CSS. Supabase provides authentication, database, and file storage services. A Python API uses DeepFace and computer-vision tools for face analysis and verification.</p>
        <div className="mt-5 flex flex-wrap gap-2">{["Next.js", "React", "TypeScript", "Tailwind CSS", "Python", "DeepFace", "Supabase"].map((technology) => <span key={technology} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">{technology}</span>)}</div>
      </section>
    </div>
  );
}
