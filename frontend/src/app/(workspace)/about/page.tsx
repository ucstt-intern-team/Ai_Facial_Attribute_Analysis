"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Fingerprint,
  ScanFace,
  ShieldCheck,
  UserPlus,
  Video,
  Sparkles,
  Eye,
  LockKeyhole,
} from "lucide-react";

const features = [
  {
    title: "Face Enrollment",
    subtitle: "Create your face profile",
    points: [
      "Capture your face",
      "Create a face profile",
      "Generate facial embeddings",
      "Save your face profile",
    ],
    image:
      "https://saltosystems.com/sites/default/files/styles/breakpoint_1920/public/images/contents/salto-xs4-face-prodcuts-mobile-self-enrollement-feature-01_0.png?itok=BHv3Mcrq",
    imageAlt: "Mobile face enrollment with facial alignment guide",
    icon: UserPlus,
    color: "blue",
    button: "Try Enrollment",
    href: "/faceenrollment",
  },
  {
    title: "Face Recognition",
    subtitle: "Analyze faces in a photo",
    points: [
      "Find faces in an image",
      "Detect multiple faces",
      "View available facial attributes",
      "Check face quality",
    ],
    image:
      "https://res.cloudinary.com/upwork-cloud/image/upload/c_scale%2Cw_1000/v1688967290/catalog/1677744763008335872/yjlzeaziksik3iiqnpqk.jpg",
    imageAlt: "Multiple faces detected with computer vision bounding boxes",
    icon: ScanFace,
    color: "purple",
    button: "Try Recognition",
    href: "/recognition",
  },
  {
    title: "Face Matching",
    subtitle: "Check if two faces match",
    points: [
      "Compare with your profile",
      "Find a face in a group photo",
      "Calculate similarity distance",
      "View matching results",
    ],
    image:
      "https://cdn.sanity.io/images/n3llol44/production/e8f2978219f25f29ca668c560a6ec3bb0a47dca0-1024x1024.png",
    imageAlt: "Two facial portraits compared with biometric landmarks",
    icon: Fingerprint,
    color: "green",
    button: "Try Matching",
    href: "/facematching",
  },
  {
    title: "Video Search",
    subtitle: "Find a face in a video",
    points: [
      "Search for a face in a video",
      "Analyze selected video frames",
      "Find potential matches",
      "View matching timestamps",
    ],
    image: "https://i.blogs.es/48ade8/sistema-de-vigilancia-chino/1200_900.jpg",
    imageAlt: "Video surveillance interface showing detected faces and matching records",
    icon: Video,
    color: "orange",
    button: "Try Video Search",
    href: "/videosearch",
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
  orange: {
    card: "border-orange-100 bg-orange-50/70 dark:border-orange-900/50 dark:bg-orange-950/20",
    icon: "bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400",
    check: "text-orange-600 dark:text-orange-400",
    button: "bg-orange-600 hover:bg-orange-700",
  },
};

const content = {
  badge: "ABOUT FACEBRIDGE",
  heroTitle: "Face tools in one place.",
  heroHighlight: "Made easier to use.",
  heroDescription:
    "FaceBridge brings face enrollment, photo review, face matching, and video search together in one workspace.",
  whyLabel: "WHAT IT HELPS WITH",
  whyTitle: "A clearer way to work with face images",
  whyDescription:
    "Use one workspace to set up a face profile, review photos, compare faces, and look for a person in selected video frames.",
  whySecond:
    "Administrators can manage user access, while each signed-in person can work with their own face profile and activity.",
  featureTitle: "Tools in FaceBridge",
  featureDescription: "Choose the tool that fits the task you need to complete.",
  privacyLabel: "RESPONSIBLE USE",
  privacyTitle: "Use face data thoughtfully",
  privacyDescription:
    "Face photos and profiles are sensitive. Upload only images you have permission to use. Similarity scores are estimates, not proof of identity, and results should be reviewed by a person.",
  footer: "FaceBridge identity workspace",
};

export default function AboutPage() {
  return (
    <main
      lang="en"
      className="min-h-screen w-full min-w-0 overflow-x-hidden bg-transparent text-slate-900 dark:bg-transparent dark:text-white"
    >
      {/* HERO */}
      <section className="mx-3 mt-3 overflow-hidden rounded-[26px] bg-gradient-to-br from-[#132c50] via-[#14243e] to-[#211c45] px-5 py-8 text-white shadow-sm sm:mx-5 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2">
              <Sparkles size={15} className="text-amber-300" />
              <span className="text-xs font-semibold tracking-wider">{content.badge}</span>
            </div>
          </div>

          <h1 className="w-full max-w-none text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
            {content.heroTitle}
            <span className="block bg-gradient-to-r from-blue-300 to-cyan-200 bg-clip-text text-3xl text-transparent sm:text-4xl lg:text-5xl">
              {content.heroHighlight}
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            {content.heroDescription}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-5 text-xs text-slate-300 sm:text-sm">
            <span className="flex items-center gap-2">
              <ScanFace size={17} className="text-cyan-300" /> Face tools
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-cyan-300" /> Image review
            </span>
          </div>
        </div>
      </section>

      {/* ABOUT OUR SYSTEM */}
      <section className="px-5 py-8 sm:px-8 sm:py-10">
        <div className="mx-auto grid max-w-7xl items-center gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-bold tracking-[0.18em] text-blue-600 dark:text-blue-400">
              {content.whyLabel}
            </p>
            <h2 className="text-2xl font-bold leading-tight sm:text-3xl">
              {content.whyTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              {content.whyDescription}
            </p>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              {content.whySecond}
            </p>
          </div>

          <div className="relative h-[190px] overflow-hidden rounded-[22px] border border-slate-200 dark:border-slate-700 sm:h-[220px]">
            <img
              src="https://facelinkpr.com/img/concepto-de-collage-de-reconocimiento-facial-_2_-_1_.webp"
              alt="Portrait with facial landmark mapping for AI face analysis"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
            <div className="absolute bottom-4 left-4 flex items-center gap-3 text-white">
              <div className="flex size-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md">
                <Eye size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold">FaceBridge workspace</p>
                <p className="text-xs text-white/70">Tools for face images</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KEY FEATURES */}
      <section className="px-5 pb-10 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-5 flex items-center gap-3">
            <Sparkles size={22} className="text-purple-500" />
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">{content.featureTitle}</h2>
              <p className="mt-1 text-xs leading-6 text-slate-500 dark:text-slate-400 sm:text-sm">
                {content.featureDescription}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              const style = colorStyles[feature.color as keyof typeof colorStyles];

              return (
                <article
                  key={feature.title}
                  className={`flex min-w-0 flex-col overflow-hidden rounded-[20px] border p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${style.card}`}
                >
                  <div className="mb-4 flex min-h-[52px] items-center gap-3">
                    <div className={`flex size-12 shrink-0 items-center justify-center rounded-[16px] ${style.icon}`}>
                      <Icon size={23} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold leading-6 text-slate-900 dark:text-white">
                        {feature.title}
                      </h3>
                      <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                        {feature.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="relative flex h-[175px] items-center justify-center overflow-hidden rounded-[16px] border border-black/5 bg-white dark:border-white/10 dark:bg-slate-900 sm:h-[165px] xl:h-[175px]">
                    <img
                      src={feature.image}
                      alt={feature.imageAlt}
                      loading="lazy"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>

                  <div className="my-4 flex-1 space-y-2">
                    {feature.points.map((point) => (
                      <div key={point} className="flex items-start gap-2">
                        <Check size={15} className={`mt-1 shrink-0 ${style.check}`} strokeWidth={2.5} />
                        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{point}</p>
                      </div>
                    ))}
                  </div>

                  <Link
                    href={feature.href}
                    className={`mt-auto flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white transition ${style.button}`}
                  >
                    {feature.button}
                    <ArrowRight size={15} />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRIVACY */}
      <section className="px-5 pb-10 sm:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[24px] bg-[#13243d] p-6 text-white sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-[15px] bg-white/10">
              <LockKeyhole size={24} className="text-cyan-300" />
            </div>
            <div className="max-w-3xl">
              <p className="text-xs font-bold tracking-wider text-cyan-300">{content.privacyLabel}</p>
              <h2 className="mt-2 text-xl font-bold leading-8">{content.privacyTitle}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-300">{content.privacyDescription}</p>
            </div>
            <ShieldCheck size={52} strokeWidth={1} className="hidden shrink-0 text-white/25 sm:ml-auto sm:block" />
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 px-5 py-5 text-center dark:border-slate-800">
        <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} {content.footer}. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
