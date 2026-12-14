"use client";

import { useState } from "react";
import { Fingerprint, ScanFace, ShieldCheck, UsersRound } from "lucide-react";

type Language = "en" | "my";

const systemAreaIcons = [Fingerprint, ScanFace, UsersRound, ShieldCheck, ScanFace, Fingerprint];

const copy = {
  en: {
    about: "About DeepFaces",
    heroTitle: "One clear place to manage identity and face verification.",
    heroBody: "DeepFaces brings account identity, face-based sign-in, and workspace activity together. People can manage their own account, while authorized administrators manage directory access from one shared dashboard.",
    badge: "Identity platform · Project overview",
    why: "Why we built it",
    whyTitle: "A practical identity workflow for a shared team.",
    whyParagraphs: [
      "Identity records, sign-in checks, and security events are often spread across different screens. DeepFaces brings those tasks into one workspace so people can understand their account status and administrators can manage the identities they are responsible for.",
      "This project demonstrates how a modern web interface can work with a Python face-processing service and a hosted authentication and database platform. It is designed for learning and demonstration, with clear feedback and an email-and-password option when a face check cannot be completed.",
    ],
    areasEyebrow: "How the workspace helps",
    areasTitle: "The main parts of the system",
    areas: [
      { title: "Personal workspace and overview", body: "The home page gives each signed-in person a quick view of their workspace, face enrollment status, and recent alerts. Administrators also see a summary of the identity directory and the tools they manage." },
      { title: "Face enrollment and sign-in", body: "People can enroll a face profile with guided camera steps, then sign in with email and password or face verification. Camera quality, lighting, and pose can affect a result, so the system provides feedback and a password sign-in option." },
      { title: "Identity and access management", body: "Administrators can review account names, email addresses, and access roles in the identity registry. Roles determine which workspace tools are available to each account." },
      { title: "Account and workspace alerts", body: "The notification center records security events and important workspace changes. Users see security alerts for their own account; administrators can also review workspace alerts. Notifications are kept for 15 days in this project." },
      { title: "Face analysis", body: "The Recognition page analyzes a camera capture or uploaded image and shows detected faces, capture quality, estimated age, and likely expression. These are automated estimates that can be wrong; they do not establish a person’s identity or personal traits." },
      { title: "Profile and account settings", body: "People can update supported profile details, such as their display name and profile picture, and review account options. Supabase Auth handles sign-in and password management." },
    ],
    privacyTitle: "Privacy and responsible use",
    privacyBody: "A face profile is sensitive information. Enroll only with the person’s knowledge and consent, limit access to authorized accounts, and protect database and service credentials. Face verification can make mistakes when images are unclear or conditions change. It should not be treated as proof of identity on its own or replace appropriate human review in high-impact decisions.",
  },
  my: {
    about: "DeepFaces အကြောင်း",
    heroTitle: "Identity နဲ့ မျက်နှာအတည်ပြုမှုကို တစ်နေရာတည်းမှာ စီမံနိုင်တဲ့ platform။",
    heroBody: "DeepFaces က account အချက်အလက်၊ မျက်နှာအသုံးပြုတဲ့ sign-in နဲ့ workspace လုပ်ဆောင်ချက်တွေကို တစ်နေရာတည်းမှာ စုစည်းပေးပါတယ်။ အသုံးပြုသူတွေက ကိုယ့် account ကို စီမံနိုင်ပြီး၊ ခွင့်ပြုထားတဲ့ admin တွေက dashboard တစ်ခုကနေ identity directory ကို စီမံနိုင်ပါတယ်။",
    badge: "Identity platform · Project မိတ်ဆက်",
    why: "ဘာကြောင့် တည်ဆောက်ခဲ့တာလဲ",
    whyTitle: "အဖွဲ့လိုက် အသုံးပြုဖို့ လက်တွေ့ကျတဲ့ identity workflow",
    whyParagraphs: [
      "Identity မှတ်တမ်းတွေ၊ sign-in စစ်ဆေးမှုတွေနဲ့ လုံခြုံရေးအသိပေးချက်တွေက စာမျက်နှာအမျိုးမျိုးမှာ ကွဲပြားနေနိုင်ပါတယ်။ DeepFaces က ဒီအရာတွေကို workspace တစ်ခုတည်းမှာ စုစည်းပေးတာကြောင့် အသုံးပြုသူတွေက ကိုယ့် account အခြေအနေကို ကြည့်နိုင်ပြီး၊ admin တွေက တာဝန်ယူထားတဲ့ identity တွေကို စီမံနိုင်ပါတယ်။",
      "ဒီ project က modern web interface တစ်ခုကို Python face-processing service နဲ့ hosted authentication/database platform တွေနဲ့ ဘယ်လိုချိတ်ဆက်နိုင်တယ်ဆိုတာ လေ့လာပြသဖို့ ရည်ရွယ်ပါတယ်။ Face check မအောင်မြင်တဲ့အခါ ဘာဖြစ်နေတယ်ဆိုတာ ရှင်းလင်းစွာပြသပြီး email နဲ့ password သုံးတဲ့ အခြား sign-in နည်းလမ်းလည်း ပေးထားပါတယ်။",
    ],
    areasEyebrow: "Workspace က ကူညီပေးတဲ့အရာများ",
    areasTitle: "စနစ်ရဲ့ အဓိကလုပ်ဆောင်ချက်များ",
    areas: [
      { title: "ကိုယ်ပိုင် workspace နဲ့ အကျဉ်းချုပ်", body: "Home page မှာ sign-in ဝင်ထားသူက ကိုယ့် workspace၊ မျက်နှာစာရင်းသွင်းထားမှုနဲ့ နောက်ဆုံးအသိပေးချက်တွေကို အလွယ်တကူ ကြည့်နိုင်ပါတယ်။ Admin တွေက identity directory အကျဉ်းချုပ်နဲ့ စီမံခန့်ခွဲရတဲ့ tools တွေကိုလည်း မြင်ရပါတယ်။" },
      { title: "မျက်နှာစာရင်းသွင်းခြင်းနဲ့ sign-in", body: "အသုံးပြုသူတွေက လမ်းညွှန်ချက်အတိုင်း ကင်မရာနဲ့ face profile စာရင်းသွင်းနိုင်ပြီး၊ နောက်ပိုင်းမှာ email/password သို့မဟုတ် face verification နဲ့ sign-in ဝင်နိုင်ပါတယ်။ ကင်မရာအရည်အသွေး၊ အလင်းရောင်နဲ့ မျက်နှာအနေအထားကြောင့် ရလဒ်ကွာနိုင်တဲ့အတွက် စနစ်က လိုအပ်တဲ့အကြံပြုချက်နဲ့ password sign-in နည်းလမ်းကို ပေးထားပါတယ်။" },
      { title: "Identity နဲ့ access စီမံခန့်ခွဲမှု", body: "Admin တွေက identity registry ထဲမှာ account အမည်၊ email နဲ့ access role တွေကို ကြည့်ရှုစီမံနိုင်ပါတယ်။ Role အလိုက် account တစ်ခုချင်းစီ အသုံးပြုနိုင်တဲ့ workspace tools တွေကို သတ်မှတ်ထားပါတယ်။" },
      { title: "Account နဲ့ workspace အသိပေးချက်များ", body: "Notification center မှာ လုံခြုံရေးဖြစ်ရပ်တွေနဲ့ workspace အတွင်း အရေးကြီးတဲ့ပြောင်းလဲမှုတွေကို မှတ်တမ်းတင်ပေးပါတယ်။ ပုံမှန်အသုံးပြုသူတွေက ကိုယ့် account နဲ့သက်ဆိုင်တဲ့ security alert တွေကို မြင်ရပြီး admin တွေက workspace alert တွေကိုပါ ကြည့်နိုင်ပါတယ်။ ဒီ project မှာ အသိပေးချက်တွေကို ၁၅ ရက် သိမ်းထားပါတယ်။" },
      { title: "မျက်နှာပုံရိပ် ခွဲခြမ်းစိတ်ဖြာမှု", body: "Recognition စာမျက်နှာမှာ ကင်မရာကရတဲ့ပုံ သို့မဟုတ် တင်ထားတဲ့ပုံကို စစ်ဆေးပြီး တွေ့ရှိတဲ့မျက်နှာ၊ ပုံရိပ်အရည်အသွေး၊ ခန့်မှန်းအသက်နဲ့ မျက်နှာအမူအရာကို ပြသပါတယ်။ ဒီရလဒ်တွေက အလိုအလျောက်ခန့်မှန်းထားတာဖြစ်လို့ မှားနိုင်ပြီး လူတစ်ဦးရဲ့ identity ကို အတည်ပြုပေးတာ မဟုတ်ပါဘူး။" },
      { title: "Profile နဲ့ account ဆက်တင်များ", body: "အသုံးပြုသူတွေက display name နဲ့ profile picture လို ပံ့ပိုးထားတဲ့ profile အချက်အလက်တွေကို ပြင်ဆင်နိုင်ပြီး account ရွေးချယ်စရာတွေကို ကြည့်နိုင်ပါတယ်။ Sign-in နဲ့ password စီမံမှုကို Supabase Auth က ကိုင်တွယ်ပေးပါတယ်။" },
    ],
    privacyTitle: "ကိုယ်ရေးအချက်အလက် လုံခြုံရေးနဲ့ တာဝန်ယူအသုံးပြုမှု",
    privacyBody: "မျက်နှာပုံရိပ်နှင့် သက်ဆိုင်သော အချက်အလက်များသည် လုံခြုံစွာ ထိန်းသိမ်းကာကွယ်ရန် လိုအပ်သည့် ကိုယ်ရေးကိုယ်တာ အချက်အလက်များဖြစ်ပါသည်။ အသုံးပြုသူရဲ့ သိရှိသဘောတူညီမှုနဲ့သာ စာရင်းသွင်းပါ၊ ခွင့်ပြုထားတဲ့ account တွေကိုသာ ဝင်ရောက်ခွင့်ပေးပါ၊ database နဲ့ service credentials တွေကိုလည်း လုံခြုံစွာ ထိန်းသိမ်းပါ။ ပုံမရှင်းတာ ဒါမှမဟုတ် အခြေအနေပြောင်းလဲတာတွေကြောင့် face verification မှားနိုင်ပါတယ်။ အရေးကြီးတဲ့ ဆုံးဖြတ်ချက်တွေမှာ ဒီရလဒ်ကို identity အတည်ပြုချက်အဖြစ် တစ်ခုတည်း အသုံးမပြုသင့်ပါဘူး။",
  },
} as const;

export default function AboutPageRoute() {
  const [language, setLanguage] = useState<Language>("en");
  const page = copy[language];

  return (
    <div lang={language} className="mx-auto w-full max-w-6xl space-y-6">
      <section className="relative overflow-hidden rounded-[28px] bg-[#10243a] p-7 text-white shadow-sm sm:p-10">
        <div aria-hidden="true" className="absolute -right-10 -top-16 size-72 rounded-full border border-blue-300/10" />
        <div aria-hidden="true" className="absolute -right-1 top-[-2.5rem] size-52 rounded-full border border-dashed border-blue-300/15" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-300">{page.about}</p>
          <div role="group" aria-label="Choose About page language" className="inline-flex rounded-xl border border-white/15 bg-slate-950/30 p-1">
            <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${language === "en" ? "bg-white text-slate-900" : "text-slate-200 hover:bg-white/10"}`}>English</button>
            <button type="button" aria-pressed={language === "my"} onClick={() => setLanguage("my")} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${language === "my" ? "bg-white text-slate-900" : "text-slate-200 hover:bg-white/10"}`}>မြန်မာ</button>
          </div>
        </div>
        <h2 className="relative z-10 mt-3 max-w-3xl text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">{page.heroTitle}</h2>
        <p className="relative z-10 mt-5 max-w-3xl text-sm leading-7 text-slate-200">{page.heroBody}</p>
        <div className="relative z-10 mt-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-[11px] font-medium text-slate-200"><Fingerprint size={14} className="text-blue-300" /> {page.badge}</div>
      </section>

      <section className="rounded-[22px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-8">
        <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Fingerprint size={19} /></span><div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">{page.why}</p><h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">{page.whyTitle}</h3></div></div>
        <div className="mt-5 max-w-4xl space-y-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
          {page.whyParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </section>

      <section className="space-y-4">
        <div><p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">{page.areasEyebrow}</p><h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{page.areasTitle}</h3></div>
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {page.areas.map(({ title, body }, index) => {
            const Icon = systemAreaIcons[index] ?? Fingerprint;
            return (
              <article key={title} className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
                <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Icon size={19} /></span>
                <h4 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h4>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{body}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rounded-[22px] border border-amber-200 bg-amber-50 p-6 dark:border-amber-900/70 dark:bg-amber-950/30 sm:p-8">
        <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-white text-amber-700 dark:bg-amber-950 dark:text-amber-300"><ShieldCheck size={19} /></span><h3 className="text-lg font-semibold text-amber-950 dark:text-amber-100">{page.privacyTitle}</h3></div>
        <p className="mt-4 max-w-4xl text-sm leading-7 text-amber-950/80 dark:text-amber-100/80">{page.privacyBody}</p>
      </section>
    </div>
  );
}
