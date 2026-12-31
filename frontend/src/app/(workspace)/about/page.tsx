
"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  UserPlus,
  Users,
  FileCheck,
  ShieldCheck,
  Sparkles,
  BookOpen,
  LockKeyhole,
  GraduationCap,
} from "lucide-react";

const features = [
  {
    title: "Student Registration",
    subtitle: "Register and submit student information",
    points: [
      "Enter personal information",
      "Provide academic details",
      "Submit registration information",
      "Create student records",
    ],
    image:
      "https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=1000&auto=format&fit=crop&q=85",
    imageAlt: "University students on campus",
    icon: UserPlus,
    color: "blue",
    button: "Try Registration",
    href: "/faceenrollment",
  },
  {
    title: "Student Information",
    subtitle: "Manage student information easily",
    points: [
      "View student information",
      "Search student records",
      "Manage student details",
      "Access organized student data",
    ],
    image:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1000&auto=format&fit=crop&q=85",
    imageAlt: "University students studying together",
    icon: Users,
    color: "purple",
    button: "Explore Students",
    href: "/recognition",
  },
  {
    title: "Registration Management",
    subtitle: "Manage student registration records",
    points: [
      "Review registration information",
      "Check student details",
      "Manage registration records",
      "Monitor registration status",
    ],
    image:
      "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=1000&auto=format&fit=crop&q=85",
    imageAlt: "Student working on academic documents",
    icon: FileCheck,
    color: "green",
    button: "Explore Management",
    href: "/facematching",
  },
];

const colorStyles = {
  blue: {
    card: "border-blue-100 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/20",
    icon: "bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
    check: "text-blue-600 dark:text-blue-400",
    button: "bg-blue-600 hover:bg-blue-700",
  },
  purple: {
    card: "border-purple-100 bg-purple-50/70 dark:border-purple-900/50 dark:bg-purple-950/20",
    icon: "bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400",
    check: "text-purple-600 dark:text-purple-400",
    button: "bg-purple-600 hover:bg-purple-700",
  },
  green: {
    card: "border-emerald-100 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    icon: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    check: "text-emerald-600 dark:text-emerald-400",
    button: "bg-emerald-600 hover:bg-emerald-700",
  },
};

const content = {
  badge: "SMART STUDENT REGISTRATION SYSTEM",

  heroTitle: "Student registration made simple.",

  heroHighlight: "A smarter way to manage students.",

  heroDescription:
    "SSRS is a digital platform designed to simplify student registration and student information management. It provides a convenient and organized way to manage student records and registration activities.",

  whyLabel: "ABOUT OUR SYSTEM",

  whyTitle: "A smarter approach to student registration",

  whyDescription:
    "Smart Student Registration System (SSRS) is developed to make student registration easier and more efficient through a centralized digital platform. It helps organize student information and simplify registration-related activities.",

  whySecond:
    "By reducing manual paperwork and improving information management, SSRS aims to provide a more convenient experience for students and university administrators.",

  featureTitle: "What SSRS Offers",

  featureDescription:
    "Explore the main features designed to support student registration and information management.",

  privacyLabel: "DATA PRIVACY & SECURITY",

  privacyTitle: "Protecting student information",

  privacyDescription:
    "Student information is important and must be handled responsibly. SSRS supports organized student record management and appropriate access to registration information.",

  footer: "SSRS · Smart Student Registration System",
};

export default function AboutPage() {
  return (
    <main
      lang="en"
      className="relative min-h-screen h-auto w-full min-w-0 overflow-x-hidden bg-transparent text-slate-900 dark:bg-transparent dark:text-white"
    >

      {/* HERO SECTION */}

      <section className="mx-3 mt-3 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#132c50] via-[#14243e] to-[#211c45] px-5 py-6 text-white shadow-sm sm:mx-5 sm:px-7 sm:py-8">

        <div className="mx-auto w-full max-w-7xl">

          <div className="mb-5">
            <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">

              <Sparkles size={13} className="shrink-0 text-amber-300" />

              <span className="text-[10px] font-semibold tracking-wider">
                {content.badge}
              </span>

            </div>
          </div>

          <h1 className="whitespace-normal break-words text-2xl font-bold leading-tight sm:text-3xl lg:text-[34px]">

            {content.heroTitle}

            <span className="mt-1 block whitespace-normal break-words bg-gradient-to-r from-blue-300 to-cyan-200 bg-clip-text text-2xl text-transparent sm:text-3xl lg:text-[30px]">
              {content.heroHighlight}
            </span>

          </h1>

          <p className="mt-3 w-full max-w-3xl whitespace-normal break-words text-[12px] leading-6 text-slate-300 sm:text-[13px]">
            {content.heroDescription}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-300 sm:text-xs">

            <span className="flex items-center gap-2">
              <GraduationCap size={15} className="shrink-0 text-cyan-300" />
              Student Registration
            </span>

            <span className="flex items-center gap-2">
              <ShieldCheck size={15} className="shrink-0 text-cyan-300" />
              Student Information
            </span>

          </div>

        </div>
      </section>

      {/* ABOUT OUR SYSTEM */}

      <section className="px-5 py-6 sm:px-8 sm:py-7">

        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-5 md:grid-cols-2">

          <div className="min-w-0">

            <p className="mb-2 text-[10px] font-bold tracking-[0.18em] text-blue-600 dark:text-blue-400">
              {content.whyLabel}
            </p>

            <h2 className="whitespace-normal break-words text-xl font-bold leading-tight sm:text-2xl">
              {content.whyTitle}
            </h2>

            <p className="mt-3 whitespace-normal break-words text-[12px] leading-6 text-slate-600 dark:text-slate-300">
              {content.whyDescription}
            </p>

            <p className="mt-2 whitespace-normal break-words text-[12px] leading-6 text-slate-600 dark:text-slate-300">
              {content.whySecond}
            </p>

          </div>

          <div className="relative h-[165px] min-w-0 overflow-hidden rounded-[18px] border border-slate-200 dark:border-slate-700 sm:h-[185px]">

            <img
              src="https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=85"
              alt="University campus building"
              className="h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />

            <div className="absolute bottom-3 left-3 flex max-w-[90%] items-center gap-2 text-white">

              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/20 backdrop-blur-md">
                <BookOpen size={17} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold">SSRS</p>

                <p className="whitespace-normal break-words text-[10px] text-white/70">
                  Smart Student Registration System
                </p>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* KEY FEATURES */}

      <section className="px-5 pb-7 sm:px-8">

        <div className="mx-auto w-full max-w-7xl">

          <div className="mb-4 flex min-w-0 items-center gap-3">

            <Sparkles size={19} className="shrink-0 text-purple-500" />

            <div className="min-w-0">

              <h2 className="text-lg font-bold sm:text-xl">
                {content.featureTitle}
              </h2>

              <p className="mt-1 whitespace-normal break-words text-[11px] leading-5 text-slate-500 dark:text-slate-400 sm:text-xs">
                {content.featureDescription}
              </p>

            </div>

          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

            {features.map((feature) => {

              const Icon = feature.icon;

              const style =
                colorStyles[feature.color as keyof typeof colorStyles];

              return (
                <article
                  key={feature.title}
                  className={`flex min-w-0 flex-col overflow-hidden rounded-[17px] border p-3 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${style.card}`}
                >

                  <div className="mb-3 flex min-h-[42px] min-w-0 items-center gap-2">

                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${style.icon}`}
                    >
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0">

                      <h3 className="whitespace-normal break-words text-xs font-bold leading-5 text-slate-900 dark:text-white">
                        {feature.title}
                      </h3>

                      <p className="whitespace-normal break-words text-[10px] leading-4 text-slate-500 dark:text-slate-400">
                        {feature.subtitle}
                      </p>

                    </div>

                  </div>

                  <div className="relative flex h-[145px] items-center justify-center overflow-hidden rounded-xl border border-black/5 bg-white dark:border-white/10 dark:bg-slate-900">

                    <img
                      src={feature.image}
                      alt={feature.imageAlt}
                      loading="lazy"
                      className="h-full w-full object-cover object-center"
                    />

                  </div>

                  <div className="my-3 flex-1 space-y-1">

                    {feature.points.map((point) => (

                      <div
                        key={point}
                        className="flex min-w-0 items-start gap-2"
                      >

                        <Check
                          size={13}
                          className={`mt-1 shrink-0 ${style.check}`}
                          strokeWidth={2.5}
                        />

                        <p className="min-w-0 whitespace-normal break-words text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                          {point}
                        </p>

                      </div>

                    ))}

                  </div>

                  <Link
                    href={feature.href}
                    className={`mt-auto flex min-h-9 w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-[11px] font-semibold text-white transition ${style.button}`}
                  >

                    {feature.button}

                    <ArrowRight size={13} className="shrink-0" />

                  </Link>

                </article>
              );

            })}

          </div>

        </div>
      </section>

      {/* PRIVACY SECTION */}

      <section className="px-5 pb-7 sm:px-8">

        <div className="mx-auto w-full max-w-7xl overflow-hidden rounded-[20px] bg-[#13243d] p-5 text-white sm:p-6">

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <LockKeyhole size={20} className="text-cyan-300" />
            </div>

            <div className="min-w-0 max-w-3xl">

              <p className="text-[10px] font-bold tracking-wider text-cyan-300">
                {content.privacyLabel}
              </p>

              <h2 className="mt-1 whitespace-normal break-words text-lg font-bold leading-7">
                {content.privacyTitle}
              </h2>

              <p className="mt-2 whitespace-normal break-words text-[12px] leading-6 text-slate-300">
                {content.privacyDescription}
              </p>

            </div>

            <ShieldCheck
              size={42}
              strokeWidth={1}
              className="hidden shrink-0 text-white/25 sm:ml-auto sm:block"
            />

          </div>

        </div>
      </section>

      {/* FOOTER */}

      <footer className="mt-2 border-t border-slate-200 px-5 py-4 text-center dark:border-slate-800">

        <p className="whitespace-normal break-words text-[10px] leading-5 text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} {content.footer}. All rights reserved.
        </p>

      </footer>

    </main>
  );
}
