
"use client";

import { useState } from "react";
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
  Info,
} from "lucide-react";

type Language = "en" | "my";

const features = [
  {
    title: {
      en: "Face Enrollment",
      my: "Face Enrollment",
    },
    subtitle: {
      en: "Create your face profile",
      my: "မျက်နှာ Profile ပြုလုပ်ခြင်း",
    },
    description: {
      en: "Register your face for future recognition.",
      my: "နောင်တွင် Recognition ပြုလုပ်နိုင်ရန် မျက်နှာ Profile ကို Register ပြုလုပ်ပါ။",
    },
    points: {
      en: [
        "Capture your face",
        "Create a face profile",
        "Generate facial embeddings",
        "Save your face profile",
      ],
      my: [
        "မျက်နှာပုံ Upload ပြုလုပ်ခြင်း",
        "Face Profile ဖန်တီးခြင်း",
        "Facial Embeddings ထုတ်ယူခြင်း",
        "မျက်နှာ Profile သိမ်းဆည်းခြင်း",
      ],
    },
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&q=90",
    imageAlt: "Face enrollment portrait",
    imageFit: "contain",
    icon: UserPlus,
    color: "blue",
    button: {
      en: "Get Started",
      my: "စတင်အသုံးပြုရန်",
    },
    href: "/faceenrollment",
  },
  {
    title: {
      en: "Face Recognition",
      my: "Face Recognition",
    },
    subtitle: {
      en: "Analyze faces in a photo",
      my: "ပုံထဲရှိ မျက်နှာများကို စစ်ဆေးခြင်း",
    },
    description: {
      en: "Discover faces and view available facial analysis results.",
      my: "ပုံထဲရှိ မျက်နှာများကို ရှာဖွေပြီး ရရှိနိုင်သော Analysis ရလဒ်များကို ကြည့်ရှုပါ။",
    },
    points: {
      en: [
        "Find faces in an image",
        "Detect multiple faces",
        "View available facial attributes",
        "Check face quality",
      ],
      my: [
        "Image ထဲရှိ မျက်နှာများ ရှာဖွေခြင်း",
        "မျက်နှာများစွာကို Detect ပြုလုပ်ခြင်း",
        "Facial Attributes များ ကြည့်ရှုခြင်း",
        "မျက်နှာပုံ အရည်အသွေး စစ်ဆေးခြင်း",
      ],
    },
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&q=90",
    imageAlt: "Full face portrait for recognition",
    imageFit: "contain",
    icon: ScanFace,
    color: "purple",
    button: {
      en: "Try Recognition",
      my: "စမ်းသပ်ရန်",
    },
    href: "/recognition",
  },
  {
    title: {
      en: "Face Matching",
      my: "Face Matching",
    },
    subtitle: {
      en: "Check if two faces match",
      my: "မျက်နှာနှစ်ခုကို နှိုင်းယှဉ်ခြင်း",
    },
    description: {
      en: "Compare a face with your enrolled profile.",
      my: "ရွေးချယ်ထားသော မျက်နှာကို Register လုပ်ထားသော Profile နှင့် နှိုင်းယှဉ်ပါ။",
    },
    points: {
      en: [
        "Compare with your profile",
        "Find a face in a group photo",
        "Calculate similarity distance",
        "View matching results",
      ],
      my: [
        "Profile နှင့် နှိုင်းယှဉ်ခြင်း",
        "Group Photo ထဲရှိ မျက်နှာ ရှာဖွေခြင်း",
        "Similarity Distance တွက်ချက်ခြင်း",
        "Matching ရလဒ်များ ကြည့်ရှုခြင်း",
      ],
    },
    image:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=900&q=90",
    imageAlt: "Full face portrait for face matching",
    imageFit: "contain",
    icon: Fingerprint,
    color: "green",
    button: {
      en: "Try Matching",
      my: "စမ်းသပ်ရန်",
    },
    href: "/facematching",
  },
  {
    title: {
      en: "Video Search",
      my: "Video Search",
    },
    subtitle: {
      en: "Find a face in a video",
      my: "Video ထဲတွင် မျက်နှာရှာဖွေခြင်း",
    },
    description: {
      en: "Search selected video frames for a reference face.",
      my: "Reference Face ကို အသုံးပြုပြီး Video Frame များအတွင်း ရှာဖွေပါ။",
    },
    points: {
      en: [
        "Search for a face in a video",
        "Analyze selected video frames",
        "Find potential matches",
        "View matching timestamps",
      ],
      my: [
        "Video ထဲတွင် မျက်နှာရှာဖွေခြင်း",
        "Video Frames များ စစ်ဆေးခြင်း",
        "ဆင်တူသော မျက်နှာများ ရှာဖွေခြင်း",
        "Matching Timestamps များ ကြည့်ရှုခြင်း",
      ],
    },
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&q=90",
    imageAlt: "Portrait representing video search",
    imageFit: "contain",
    icon: Video,
    color: "orange",
    button: {
      en: "Try Video Search",
      my: "စမ်းသပ်ရန်",
    },
    href: "/videosearch",
  },
];

const colorStyles = {
  blue: {
    card: "border-blue-100 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/20",
    icon: "bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
    check: "text-blue-600 dark:text-blue-400",
    button: "bg-blue-600 hover:bg-blue-700",
    overlay: "text-blue-600",
  },
  purple: {
    card: "border-purple-100 bg-purple-50/70 dark:border-purple-900/50 dark:bg-purple-950/20",
    icon: "bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400",
    check: "text-purple-600 dark:text-purple-400",
    button: "bg-purple-600 hover:bg-purple-700",
    overlay: "text-purple-600",
  },
  green: {
    card: "border-emerald-100 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    icon: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    check: "text-emerald-600 dark:text-emerald-400",
    button: "bg-emerald-600 hover:bg-emerald-700",
    overlay: "text-emerald-600",
  },
  orange: {
    card: "border-orange-100 bg-orange-50/70 dark:border-orange-900/50 dark:bg-orange-950/20",
    icon: "bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400",
    check: "text-orange-600 dark:text-orange-400",
    button: "bg-orange-600 hover:bg-orange-700",
    overlay: "text-orange-600",
  },
};

const text = {
  en: {
    breadcrumb: "About us",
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
    featureLabel: "TOOLS",
    featureTitle: "Tools in FaceBridge",
    featureDescription:
      "Choose the tool that fits the task you need to complete.",
    privacyLabel: "RESPONSIBLE USE",
    privacyTitle: "Use face data thoughtfully",
    privacyDescription:
      "Face photos and profiles are sensitive. Upload only images you have permission to use. Similarity scores are estimates, not proof of identity, and results should be reviewed by a person.",
    footer: "FaceBridge identity workspace",
  },
  my: {
    breadcrumb: "ကျွန်ုပ်တို့အကြောင်း",
    badge: "FACEBRIDGE အကြောင်း",
    heroTitle: "မျက်နှာဆိုင်ရာ လုပ်ဆောင်ချက်များ",
    heroHighlight: "တစ်နေရာတည်းတွင်။",
    heroDescription:
      "FaceBridge တွင် မျက်နှာစာရင်းသွင်းခြင်း၊ ပုံများကို စစ်ဆေးခြင်း၊ မျက်နှာနှိုင်းယှဉ်ခြင်းနှင့် ဗီဒီယိုအတွင်း ရှာဖွေခြင်းတို့ကို တစ်နေရာတည်းတွင် အသုံးပြုနိုင်ပါသည်။",
    whyLabel: "အသုံးဝင်ပုံ",
    whyTitle: "မျက်နှာပုံများနှင့် အလုပ်လုပ်ရန် ပိုမိုလွယ်ကူသော နည်းလမ်း",
    whyDescription:
      "မျက်နှာ Profile ပြုလုပ်ခြင်း၊ ဓာတ်ပုံများကို စစ်ဆေးခြင်း၊ မျက်နှာများကို နှိုင်းယှဉ်ခြင်းနှင့် ရွေးချယ်ထားသော ဗီဒီယို Frame များအတွင်း ရှာဖွေခြင်းတို့ကို တစ်နေရာတည်းတွင် ပြုလုပ်နိုင်ပါသည်။",
    whySecond:
      "Administrator များက အသုံးပြုသူများကို စီမံနိုင်ပြီး၊ ဝင်ရောက်ထားသော အသုံးပြုသူတစ်ဦးချင်းစီက မိမိ၏ Profile နှင့် လုပ်ဆောင်ချက်များကို အသုံးပြုနိုင်ပါသည်။",
    featureLabel: "လုပ်ဆောင်ချက်များ",
    featureTitle: "FaceBridge တွင် အသုံးပြုနိုင်သော Tools များ",
    featureDescription:
      "လုပ်ဆောင်လိုသော အလုပ်နှင့် ကိုက်ညီသည့် Tool ကို ရွေးချယ်ပါ။",
    privacyLabel: "တာဝန်ယူအသုံးပြုမှု",
    privacyTitle: "မျက်နှာဆိုင်ရာ အချက်အလက်များကို ဂရုတစိုက် အသုံးပြုပါ",
    privacyDescription:
      "မျက်နှာဓာတ်ပုံများနှင့် Profile များသည် အရေးကြီးသော ကိုယ်ရေးအချက်အလက်များဖြစ်ပါသည်။ အသုံးပြုခွင့်ရှိသော ပုံများကိုသာ Upload လုပ်ပါ။ Similarity Score သည် ခန့်မှန်းတန်ဖိုးသာဖြစ်ပြီး လူတစ်ဦး၏ အထောက်အထားကို အတည်ပြုခြင်းမဟုတ်ပါ။ ရလဒ်များကို လူက ပြန်လည်စစ်ဆေးသင့်ပါသည်။",
    footer: "FaceBridge Identity Workspace",
  },
};

export default function AboutPage() {
  const [language, setLanguage] = useState<Language>("en");

  const content = text[language];

  const myanmarFont =
    language === "my"
      ? "'Noto Sans Myanmar', 'Myanmar Text', sans-serif"
      : "inherit";

  return (
    <main
      lang={language === "my" ? "my" : "en"}
      style={{ fontFamily: myanmarFont }}
      className="min-h-screen overflow-x-hidden bg-[#f5f7fb] text-slate-900 dark:bg-[#080f1c] dark:text-white"
    >
      {/* HERO */}
      <section className="mx-3 mt-3 overflow-hidden rounded-[26px] bg-gradient-to-br from-[#132c50] via-[#14243e] to-[#211c45] px-5 py-8 text-white shadow-sm sm:mx-5 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2">
              <Sparkles size={15} className="text-amber-300" />
              <span className="text-xs font-semibold tracking-wider">
                {content.badge}
              </span>
            </div>

            <div className="flex rounded-full border border-white/20 bg-white/10 p-1">
              <button
                onClick={() => setLanguage("en")}
                className={`rounded-full px-4 py-2 text-xs font-semibold ${
                  language === "en"
                    ? "bg-white text-slate-900"
                    : "text-white/80"
                }`}
              >
                ENG
              </button>
              <button
                onClick={() => setLanguage("my")}
                className={`rounded-full px-4 py-2 text-xs font-semibold leading-[2] ${
                  language === "my"
                    ? "bg-white text-slate-900"
                    : "text-white/80"
                }`}
              >
                မြန်မာ
              </button>
            </div>
          </div>

          <h1 className="max-w-3xl text-3xl font-bold leading-[1.6] sm:text-4xl lg:text-5xl">
            {content.heroTitle}
            <span className="block bg-gradient-to-r from-blue-300 to-cyan-200 bg-clip-text text-transparent">
              {content.heroHighlight}
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-[2.1] text-slate-300 sm:text-base">
            {content.heroDescription}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-5 text-xs text-slate-300 sm:text-sm">
            <span className="flex items-center gap-2">
              <ScanFace size={17} className="text-cyan-300" />
              Face tools
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-cyan-300" />
              Image review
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
            <h2 className="text-2xl font-bold leading-[1.7] sm:text-3xl">
              {content.whyTitle}
            </h2>
            <p className="mt-3 text-sm leading-[2.1] text-slate-600 dark:text-slate-300">
              {content.whyDescription}
            </p>
            <p className="mt-3 text-sm leading-[2.1] text-slate-600 dark:text-slate-300">
              {content.whySecond}
            </p>
          </div>

          <div className="relative h-[190px] overflow-hidden rounded-[22px] border border-slate-200 dark:border-slate-700 sm:h-[220px]">
            <img
              src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1000&q=85"
              alt="Technology and data analysis"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
            <div className="absolute bottom-4 left-4 flex items-center gap-3 text-white">
              <div className="flex size-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md">
                <Eye size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  FaceBridge workspace
                </p>
                <p className="text-xs text-white/70">
                  Tools for face images
                </p>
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
              <h2 className="text-xl font-bold sm:text-2xl">
                {content.featureTitle}
              </h2>
              <p className="mt-1 text-xs leading-[2] text-slate-500 dark:text-slate-400 sm:text-sm">
                {content.featureDescription}
              </p>
            </div>
          </div>

          {/* FOUR COMPACT CARDS */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              const style = colorStyles[feature.color as keyof typeof colorStyles];

              return (
                <article
                  key={feature.title.en}
                  className={`flex min-w-0 flex-col overflow-hidden rounded-[20px] border p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${style.card}`}
                >
                  {/* CARD HEADING */}
                  <div className="mb-4 flex min-h-[52px] items-center gap-3">
                    <div className={`flex size-12 shrink-0 items-center justify-center rounded-[16px] ${style.icon}`}>
                      <Icon size={23} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold leading-[1.8] text-slate-900 dark:text-white">
                        {feature.title[language]}
                      </h3>
                      <p className="text-[11px] leading-[1.9] text-slate-500 dark:text-slate-400">
                        {feature.subtitle[language]}
                      </p>
                    </div>
                  </div>

                  {/* PHOTO: FULL ORIGINAL IMAGE, NO CROPPING */}
                  <div className="relative flex h-[175px] items-center justify-center overflow-hidden rounded-[16px] border border-black/5 bg-white dark:border-white/10 dark:bg-slate-900 sm:h-[165px] xl:h-[175px]">
                    <img
                      src={feature.image}
                      alt={feature.imageAlt}
                      loading="lazy"
                      className="h-full w-full object-contain object-center"
                    />
                    <div className="absolute inset-x-2 bottom-2 flex items-center gap-2 rounded-xl border border-white/50 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-md dark:border-slate-600 dark:bg-slate-900/90">
                      <span className={`shrink-0 ${style.overlay}`}>
                        <Check size={14} />
                      </span>
                      <p className="text-[11px] font-medium leading-[1.8] text-slate-800 dark:text-slate-100">
                        {feature.description[language]}
                      </p>
                    </div>
                  </div>

                  {/* FEATURE POINTS */}
                  <div className="my-4 flex-1 space-y-2">
                    {feature.points[language].map((point, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <Check
                          size={15}
                          className={`mt-1 shrink-0 ${style.check}`}
                          strokeWidth={2.5}
                        />
                        <p className="text-xs leading-[2] text-slate-600 dark:text-slate-300">
                          {point}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* ACTION BUTTON */}
                  <Link
                    href={feature.href}
                    className={`mt-auto flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white transition ${style.button}`}
                  >
                    {feature.button[language]}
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
              <p className="text-xs font-bold tracking-wider text-cyan-300">
                {content.privacyLabel}
              </p>
              <h2 className="mt-2 text-xl font-bold leading-[1.7]">
                {content.privacyTitle}
              </h2>
              <p className="mt-2 text-sm leading-[2.1] text-slate-300">
                {content.privacyDescription}
              </p>
            </div>
            <ShieldCheck
              size={52}
              strokeWidth={1}
              className="hidden shrink-0 text-white/25 sm:ml-auto sm:block"
            />
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 px-5 py-5 text-center dark:border-slate-800">
        <p className="text-xs leading-[2] text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} {content.footer}. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
