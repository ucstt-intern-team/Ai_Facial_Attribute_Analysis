
"use client";

import { useState } from "react";
import { useWorkspacePage } from "../_components/workspace-page-context";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  Image,
  LockKeyhole,
  ScanFace,
  ScanEye,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Video,
  Workflow,
  Zap,
  Layers3,
} from "lucide-react";

/* ==========================================
   AI MODELS
========================================== */

const modelDetails = [
  {
    name: "FaceNet512",
    dimension: "512 Dimensions",
    category: "Face Embedding Model",
    type: "Recognition",
    icon: ScanFace,
    gradient: "from-blue-500 to-cyan-400",
    iconBg: "bg-blue-500/10 text-blue-500",
    description:
      "Creates a 512-dimensional face embedding for comparison.",
    how: [
      "Receive a face image.",
      "Align the face.",
      "Generate a 512-D embedding.",
      "Compare embeddings.",
    ],
  },
  {
    name: "ArcFace",
    dimension: "512 Dimensions",
    category: "Face Embedding Model",
    type: "Recognition",
    icon: ScanFace,
    gradient: "from-purple-500 to-pink-400",
    iconBg: "bg-purple-500/10 text-purple-500",
    description:
      "Generates distinctive facial embeddings for recognition.",
    how: [
      "Receive a face image.",
      "Extract facial features.",
      "Generate a face embedding.",
      "Compare with another embedding.",
    ],
  },
  {
    name: "DeepFace",
    dimension: "Framework",
    category: "Facial Attribute Analysis",
    type: "Analysis",
    icon: Activity,
    gradient: "from-cyan-500 to-blue-500",
    iconBg: "bg-cyan-500/10 text-cyan-500",
    description:
      "Framework for facial analysis and FaceNet512 / ArcFace embeddings.",
    how: [
      "Receive a face image.",
      "Analyze age, gender and emotion.",
      "Generate FaceNet512 / ArcFace embeddings.",
      "Return analysis results and embeddings.",
    ],
  },
  {
    name: "RetinaFace",
    dimension: "Face Detector",
    category: "Face Detection Model",
    type: "Detection",
    icon: ScanSearch,
    gradient: "from-amber-500 to-orange-400",
    iconBg: "bg-amber-500/10 text-amber-500",
    description:
      "Detects and locates faces in full images and image tiles.",
    how: [
      "Receive an image or tile.",
      "Locate faces and facial features.",
      "Return face boxes and confidence.",
      "Merge overlapping detections.",
    ],
  },
  {
    name: "MediaPipe FaceMesh",
    dimension: "Facial Landmarks",
    category: "Face Landmark Detection",
    type: "Detection",
    icon: ScanEye,
    gradient: "from-emerald-500 to-teal-400",
    iconBg: "bg-emerald-500/10 text-emerald-500",
    description:
      "Detects facial landmarks for pose checks, eye measurements and video processing.",
    how: [
      "Receive an image or camera frame.",
      "Detect facial landmarks.",
      "Check landmark positions.",
      "Validate face pose.",
    ],
  },
  {
    name: "OpenCV",
    dimension: "Image Processing",
    category: "Computer Vision Library",
    type: "Detection Support",
    icon: Image,
    gradient: "from-slate-500 to-slate-700",
    iconBg: "bg-slate-500/10 text-slate-600",
    description:
      "Handles image processing, face cropping, alignment and video-frame extraction.",
    how: [
      "Read images and video frames.",
      "Resize images and face crops.",
      "Crop and align face regions.",
      "Provide the OpenCV detector option.",
    ],
  },

];

/* ==========================================
   WORKFLOW DETAILS
========================================== */

const workflowDetails = [
  {
    title: "Face Enrollment",
    subtitle: "Capture poses and create a profile",
    icon: UserPlus,
    color: "blue",
    input: "Five guided face images.",
    output:
      "Saved face profile with model embeddings.",
    model:
      "FaceMesh pose checks and FaceNet512 / ArcFace embeddings.",
    steps: [
      {
        title: "Guided Capture",
        description:
          "Capture front, left, right, up and down poses.",
      },
      {
        title: "Pose Check",
        description:
          "Check each head pose with facial landmarks.",
      },
      {
        title: "Capture Validation",
        description:
          "Validate face position and image quality.",
      },
      {
        title: "Embedding Generation",
        description:
          "Generate embeddings from aligned faces.",
      },
      {
        title: "Save Profile",
        description:
          "Save embeddings to the user profile.",
      },
    ],
  },
  {
    title: "Face Recognition",
    subtitle: "Detect and analyze faces",
    icon: ScanFace,
    color: "purple",
    input: "Uploaded image or live camera.",
    output:
      "Detected faces and analysis results.",
    model:
      "RetinaFace, MediaPipe and OpenCV detect faces. DeepFace estimates age, gender and emotion.",
    steps: [
      {
        title: "Choose an Input",
        description:
          "Upload an image or use the camera.",
      },
      {
        title: "Face Detection",
        description:
          "Detect one or more faces.",
      },
      {
        title: "Review Face Details",
        description:
          "Review face quality and estimates.",
      },
      {
        title: "Facial Analysis",
        description:
          "Estimate age, gender, expression and skin shade.",
      },
      {
        title: "Display Results",
        description:
          "Display each face result.",
      },
    ],
  },
  {
    title: "Face Matching",
    subtitle: "Compare faces or search a group photo",
    icon: ScanFace,
    color: "green",
    input: "Enrolled profile or reference image.",
    output:
      "Similarity score and match result.",
    model:
      "FaceNet512 / ArcFace embeddings and thresholds.",
    steps: [
      {
        title: "Select Faces",
        description:
          "Select a profile or upload a group and reference photo.",
      },
      {
        title: "Face Detection",
        description:
          "Detect and crop faces.",
      },
      {
        title: "Embedding Generation",
        description:
          "Generate face embeddings.",
      },
      {
        title: "Similarity Comparison",
        description:
          "Compare embedding similarity.",
      },
      {
        title: "Matching Result",
        description:
          "Apply the threshold and show the result.",
      },
    ],
  },
  {
    title: "Video Search",
    subtitle: "Find a face in video frames",
    icon: Video,
    color: "orange",
    input: "Reference face image and video.",
    output:
      "Possible matches and timestamps.",
    model:
      "MediaPipe processes video frames; FaceNet512 / ArcFace compare face embeddings.",
    steps: [
      {
        title: "Upload Reference Face",
        description:
          "Choose a reference face.",
      },
      {
        title: "Upload Video",
        description:
          "Upload a video.",
      },
      {
        title: "Frame Extraction",
        description:
          "Extract video frames.",
      },
      {
        title: "Face Detection",
        description:
          "Detect faces in each frame.",
      },
      {
        title: "Face Comparison",
        description:
          "Compare faces with the reference.",
      },
      {
        title: "Display Matches",
        description:
          "Show matches and timestamps.",
      },
    ],
  },
];

/* ==========================================
   COLORS
========================================== */

const colorMap = {
  blue: {
    icon: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
    number: "bg-blue-600",
    active: "border-blue-300 bg-blue-50 dark:border-blue-500/50 dark:bg-blue-500/10",
    text: "text-blue-600 dark:text-blue-400",
  },
  purple: {
    icon: "bg-purple-50 text-purple-600 dark:bg-purple-500/10 dark:text-purple-400",
    number: "bg-purple-600",
    active: "border-purple-300 bg-purple-50 dark:border-purple-500/50 dark:bg-purple-500/10",
    text: "text-purple-600 dark:text-purple-400",
  },
  green: {
    icon: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
    number: "bg-emerald-600",
    active: "border-emerald-300 bg-emerald-50 dark:border-emerald-500/50 dark:bg-emerald-500/10",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  orange: {
    icon: "bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400",
    number: "bg-orange-600",
    active: "border-orange-300 bg-orange-50 dark:border-orange-500/50 dark:bg-orange-500/10",
    text: "text-orange-600 dark:text-orange-400",
  },
};

type TabName = "models" | "workflow";

/* ==========================================
   SETTINGS PAGE
========================================== */

export default function InformationRetrievalPage() {
  const { role } = useWorkspacePage();
  const [activeTab, setActiveTab] = useState<TabName>("models");
  const [activeWorkflow, setActiveWorkflow] = useState(0);

  if (role !== "student_affairs") {
    return (
      <main className="flex min-h-[50vh] items-center justify-center px-5 py-12">
        <section className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Student Affairs access required</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Model information is available to Student Affairs staff.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-full w-full min-w-0 flex-1 flex-col overflow-x-clip bg-transparent px-3 py-4 text-slate-900 dark:bg-transparent dark:text-white min-[480px]:px-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 sm:space-y-8">

        {/* PAGE HEADER */}

        <section aria-labelledby="settings-page-title" className="relative isolate block w-full min-w-0 overflow-hidden rounded-[24px] border border-[#1b3552] bg-[#0B1B2E] p-4 text-white shadow-lg min-[480px]:p-5 sm:p-8">
          <div className="absolute -right-10 -top-10 size-48 rounded-full bg-blue-500/15 blur-3xl" />

          <div className="relative z-10 flex w-full min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
            <div className="w-full min-w-0">
              <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-blue-50 px-3 py-2 text-[10px] font-bold tracking-widest text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <Sparkles size={14} />
                UNIVERSITY ENROLLMENT TECHNOLOGY
              </div>

              <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                System Overview
              </h1>

              <p className="mt-3 w-full max-w-2xl text-xs leading-6 text-slate-300 min-[480px]:text-sm sm:leading-7">
                Review the face analysis models and university enrollment workflows used by this system.
              </p>
            </div>

            {/* AI FACE SCANNING ILLUSTRATION */}
            <div
              aria-hidden="true"
              className="relative hidden size-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-blue-500/20 via-cyan-400/10 to-indigo-500/20 shadow-inner shadow-blue-300/10 md:flex lg:size-24"
            >
              <svg
                viewBox="0 0 96 96"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-[82%] w-[82%]"
              >
                <path d="M18 31V20H29M67 20H78V31M78 65V76H67M29 76H18V65" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M48 17C35.8 17 27 26.7 27 40.2V49C27 64.2 36.2 77 48 77C59.8 77 69 64.2 69 49V40.2C69 26.7 60.2 17 48 17Z" stroke="#BFDBFE" strokeWidth="2.2" />
                <path d="M37 42H41M55 42H59M42 57C45.5 60 50.5 60 54 57" stroke="#67E8F9" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M48 45L45 52H51L48 45Z" stroke="#93C5FD" strokeWidth="1.8" strokeLinejoin="round" />
                <circle cx="37" cy="42" r="2" fill="#67E8F9" />
                <circle cx="59" cy="42" r="2" fill="#67E8F9" />
                <circle cx="48" cy="57" r="2" fill="#67E8F9" />
                <path d="M24 48H72" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="3 4" opacity="0.8" />
                <path d="M48 9V14M48 82V87M9 48H14M82 48H87" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span className="absolute left-4 right-4 top-1/2 h-px -translate-y-1/2 animate-pulse bg-cyan-300/80 shadow-[0_0_10px_2px_rgba(103,232,249,0.65)]" />
            </div>
          </div>

          {/* COMPACT STATISTICS UNDER THE PAGE TITLE */}
          <div className="relative z-10 mt-5 grid w-full min-w-0 grid-cols-2 gap-2 sm:mt-6 sm:gap-3 xl:grid-cols-4">
            {[
              {
                label: "Technologies",
                value: "06",
                description: "Models & CV tools",
                icon: BrainCircuit,
                color: "text-blue-300",
                bg: "bg-blue-400/10",
              },
              {
                label: "Main Functions",
                value: "04",
                description: "Core workflows",
                icon: Workflow,
                color: "text-purple-300",
                bg: "bg-purple-400/10",
              },
              {
                label: "Embedding Size",
                value: "512-D",
                description: "FaceNet512 / ArcFace",
                icon: Database,
                color: "text-emerald-300",
                bg: "bg-emerald-400/10",
              },
              {
                label: "Capture Poses",
                value: "05",
                description: "Guided enrollment",
                icon: Eye,
                color: "text-orange-300",
                bg: "bg-orange-400/10",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 py-2.5 backdrop-blur-sm sm:gap-3 sm:px-3 sm:py-3"
                >
                  <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${item.bg}`}>
                    <Icon size={16} className={item.color} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-bold leading-tight text-white sm:text-lg">
                      {item.value}
                    </p>
                    <p className="truncate text-[10px] font-semibold text-slate-200 sm:text-[11px]">
                      {item.label}
                    </p>
                    <p className="hidden truncate text-[9px] text-slate-400 min-[480px]:block">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SYSTEM EXPLORER */}

        <section>
          <div className="flex min-w-0 flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">
                System Explorer
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Explore models and workflows.
              </p>
            </div>

            <div className="grid w-full min-w-0 grid-cols-2 rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:w-auto sm:p-1.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                onClick={() => setActiveTab("models")}
                className={`flex items-center gap-2 rounded-lg px-2 py-3 text-[11px] font-semibold transition sm:px-4 sm:py-2.5 sm:text-xs ${
                  activeTab === "models"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <BrainCircuit size={16} />
                AI Models
              </button>

              <button
                onClick={() => setActiveTab("workflow")}
                className={`flex items-center gap-2 rounded-lg px-2 py-3 text-[11px] font-semibold transition sm:px-4 sm:py-2.5 sm:text-xs ${
                  activeTab === "workflow"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Workflow size={16} />
                Workflows
              </button>
            </div>
          </div>
        </section>

        {/* ==================================
            AI MODELS
        ================================== */}

        {activeTab === "models" && (
          <section className="space-y-6">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <div className="flex items-center gap-2">
                  <Layers3 size={20} className="text-blue-500" />
                  <h2 className="text-xl font-bold sm:text-2xl">
                    AI Models & Technologies
                  </h2>
                </div>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Key technologies used by Campus Enrollment.
                </p>
              </div>

              <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300">
                06 Technologies
              </span>
            </div>

            <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-6">
              {modelDetails.map((model, index) => {
                const Icon = model.icon;

                return (
                  <article
                    key={model.name}
                    className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-[0_8px_30px_-18px_rgba(15,23,42,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-[0_20px_45px_-22px_rgba(37,99,235,0.28)] dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className={`h-1 bg-gradient-to-r ${model.gradient}`} />

                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5 ${model.iconBg}`}>
                            <Icon size={23} strokeWidth={1.9} />
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-base font-bold">
                              {model.name}
                            </h3>
                            <span className="mt-1.5 inline-flex max-w-full rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {model.dimension}
                            </span>
                            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                              {model.category}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        <span className={`bg-gradient-to-r ${model.gradient} bg-clip-text text-[10px] font-bold text-transparent`}>
                          {model.type}
                        </span>
                      </div>

                      <p className="mt-4 min-h-[76px] text-[13px] leading-6 text-slate-600 dark:text-slate-300">
                        {model.description}
                      </p>

                      <div className="mt-5 flex-1 rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4 dark:border-slate-800 dark:from-slate-800/80 dark:to-slate-800/30 sm:p-5">
                        <div className="flex items-center gap-2">
                          <Zap size={15} className="text-blue-500" />
                          <p className="text-xs font-bold">
                            How it works
                          </p>
                        </div>

                        <div className="mt-4 space-y-3">
                          {model.how.map((step, stepIndex) => (
                            <div key={stepIndex} className="flex items-start gap-3">
                              <span className={`flex size-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${model.gradient} text-[10px] font-bold text-white`}>
                                {stepIndex + 1}
                              </span>

                              <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                                {step}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

          </section>
        )}

        {/* ==================================
            WORKFLOWS - CLEAN DESIGN
        ================================== */}

        {activeTab === "workflow" && (
          <section className="space-y-7">

            {/* MINIMAL WORKFLOW HERO */}

            <div className="relative min-w-0 overflow-hidden rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
              <div className="absolute -right-10 -top-10 size-48 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-500/10" />

              <div className="relative z-10">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    <Workflow size={21} />
                  </div>

                  <span className="text-[10px] font-bold tracking-[0.2em] text-blue-600 dark:text-blue-400">
                    SYSTEM PROCESS EXPLORER
                  </span>
                </div>

                <div className="mt-6 max-w-2xl">
                  <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                    How Campus Enrollment Works
                  </h2>

                  <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">
                    Four core processes: enrollment, recognition, matching and video search.
                  </p>
                </div>

                <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { value: "01", label: "Enrollment", color: "text-blue-600" },
                    { value: "02", label: "Recognition", color: "text-purple-600" },
                    { value: "03", label: "Matching", color: "text-emerald-600" },
                    { value: "04", label: "Video Search", color: "text-orange-600" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <p className={`text-2xl font-bold ${item.color}`}>
                        {item.value}
                      </p>

                      <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* WORKFLOW SELECTOR */}

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold">
                  Select a Workflow
                </h3>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Select a process.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
                {workflowDetails.map((workflow, index) => {
                  const Icon = workflow.icon;
                  const style = colorMap[workflow.color as keyof typeof colorMap];
                  const selected = activeWorkflow === index;

                  return (
                    <button
                      key={workflow.title}
                      onClick={() => setActiveWorkflow(index)}
                      className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 hover:-translate-y-1 ${
                        selected
                          ? `${style.active} shadow-sm`
                          : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
                      }`}
                    >
                      {selected && (
                        <div className={`absolute left-0 top-0 h-1 w-full ${style.number}`} />
                      )}

                      <div className="flex items-center justify-between">
                        <div className={`flex size-12 items-center justify-center rounded-xl ${style.icon}`}>
                          <Icon size={23} />
                        </div>

                        <span className={`flex size-7 items-center justify-center rounded-full text-[10px] font-bold ${
                          selected
                            ? `${style.number} text-white`
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                        }`}>
                          0{index + 1}
                        </span>
                      </div>

                      <h4 className="mt-4 text-sm font-bold">
                        {workflow.title}
                      </h4>

                      <p className="mt-2 min-h-10 text-[10px] leading-5 text-slate-500 dark:text-slate-400">
                        {workflow.subtitle}
                      </p>

                      <div className="mt-3 flex items-center justify-between">
                        <span className={`text-[10px] font-bold ${selected ? style.text : "text-slate-400"}`}>
                          {selected ? "Currently viewing" : "Explore workflow"}
                        </span>

                        <ArrowRight
                          size={15}
                          className={`transition-transform group-hover:translate-x-1 ${selected ? style.text : "text-slate-400"}`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SELECTED WORKFLOW */}

            {(() => {
              const workflow = workflowDetails[activeWorkflow];
              const style = colorMap[workflow.color as keyof typeof colorMap];
              const Icon = workflow.icon;

              return (
                <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

                  {/* WORKFLOW HEADER */}

                  <div className="border-b border-slate-100 p-4 dark:border-slate-800 sm:p-6 md:p-8">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`flex size-14 shrink-0 items-center justify-center rounded-2xl ${style.icon}`}>
                          <Icon size={27} />
                        </div>

                        <div>
                          <p className={`text-[10px] font-bold tracking-[0.2em] ${style.text}`}>
                            WORKFLOW 0{activeWorkflow + 1}
                          </p>

                          <h3 className="mt-1 text-xl font-bold sm:text-2xl">
                            {workflow.title}
                          </h3>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {workflow.subtitle}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-2 self-start rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <span className="size-2 rounded-full bg-emerald-500" />
                        Process Overview
                      </span>
                    </div>
                  </div>

                  {/* PROCESSING TIMELINE */}

                  <div className="p-4 sm:p-6 md:p-8">
                    <div className="mb-7 flex items-center justify-between">
                      <div>
                        <h4 className="text-base font-bold">
                          Processing Pipeline
                        </h4>

                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Step-by-step system execution
                        </p>
                      </div>

                      <span className="rounded-lg bg-slate-100 px-3 py-2 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {workflow.steps.length} STEPS
                      </span>
                    </div>

                    <div className="space-y-4">
                      {workflow.steps.map((step, index) => {
                        const isLast = index === workflow.steps.length - 1;

                        return (
                          <div key={step.title} className="relative flex gap-4">
                            <div className="flex flex-col items-center">
                              <div className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm ${style.number}`}>
                                {String(index + 1).padStart(2, "0")}
                              </div>

                              {!isLast && (
                                <div className="my-2 w-px flex-1 bg-slate-200 dark:bg-slate-700" />
                              )}
                            </div>

                            <div className="mb-3 min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800 sm:p-5">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className={`text-[9px] font-bold uppercase tracking-widest ${style.text}`}>
                                    STEP {String(index + 1).padStart(2, "0")}
                                  </p>

                                  <h5 className="mt-1 text-sm font-bold">
                                    {step.title}
                                  </h5>
                                </div>

                                {isLast ? (
                                  <CheckCircle2 size={19} className="shrink-0 text-emerald-500" />
                                ) : (
                                  <ArrowRight size={17} className="shrink-0 text-slate-300" />
                                )}
                              </div>

                              <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">
                                {step.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* INPUT / PROCESSING / OUTPUT */}

                    <div className="mt-6 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
                      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 dark:border-blue-900/40 dark:bg-blue-950/20">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          <Eye size={21} />
                        </div>

                        <p className="mt-4 text-xs font-bold text-blue-800 dark:text-blue-300">
                          INPUT
                        </p>

                        <p className="mt-2 text-[11px] leading-6 text-blue-900/80 dark:text-blue-200/80">
                          {workflow.input}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-5 dark:border-purple-900/40 dark:bg-purple-950/20">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                          <Cpu size={21} />
                        </div>

                        <p className="mt-4 text-xs font-bold text-purple-800 dark:text-purple-300">
                          PROCESSING
                        </p>

                        <p className="mt-2 text-[11px] leading-6 text-purple-900/80 dark:text-purple-200/80">
                          {workflow.model}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <Database size={21} />
                        </div>

                        <p className="mt-4 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                          OUTPUT
                        </p>

                        <p className="mt-2 text-[11px] leading-6 text-emerald-900/80 dark:text-emerald-200/80">
                          {workflow.output}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* TECHNOLOGY EXPLANATION */}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[22px] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
                    <ScanFace size={22} />
                  </div>

                  <div>
                    <h4 className="text-sm font-bold">
                      Face Embedding
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Identity representation
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-7 text-slate-500 dark:text-slate-400">
                  A numerical face representation used for identity comparison.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-blue-50 px-3 py-2 text-[10px] font-semibold text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
                    FaceNet512
                  </span>
                  <span className="rounded-lg bg-purple-50 px-3 py-2 text-[10px] font-semibold text-purple-600 dark:bg-purple-500/10 dark:text-purple-300">
                    ArcFace
                  </span>
                </div>
              </div>

              <div className="rounded-[22px] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
                    <Activity size={22} />
                  </div>

                  <div>
                    <h4 className="text-sm font-bold">
                      Similarity Comparison
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Facial matching process
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-7 text-slate-500 dark:text-slate-400">
                  Compares face embeddings against a set threshold.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-purple-50 px-3 py-2 text-[10px] font-semibold text-purple-600 dark:bg-purple-500/10 dark:text-purple-300">
                    Embeddings
                  </span>
                  <span className="rounded-lg bg-emerald-50 px-3 py-2 text-[10px] font-semibold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                    Threshold
                  </span>
                </div>
              </div>
            </div>

            {/* PRIVACY NOTICE */}

            <div className="flex items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
              <ShieldCheck
                size={22}
                className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
              />

              <div>
                <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300">
                  Responsible Facial Data Processing
                </h4>

                <p className="mt-2 text-[11px] leading-6 text-amber-900/80 dark:text-amber-200/80">
                  Use facial data with permission. Results are estimates, not proof of identity.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* PRIVACY & SECURITY */}

        <section className="rounded-[22px] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <LockKeyhole size={23} />
            </div>

            <div className="max-w-3xl">
              <p className="text-[10px] font-bold tracking-widest text-blue-600 dark:text-blue-400">
                PRIVACY & SECURITY
              </p>

              <h2 className="mt-2 text-xl font-bold">
                Responsible Use of Facial Data
              </h2>

              <p className="mt-2 text-xs leading-7 text-slate-500 dark:text-slate-400">
                Use permitted images, protect stored embeddings and limit access. Results are estimates, not proof of identity.
              </p>
            </div>

            <ShieldCheck
              size={48}
              strokeWidth={1.3}
              className="hidden shrink-0 text-emerald-500/40 sm:ml-auto sm:block"
            />
          </div>
        </section>

        {/* FOOTER 

        <footer className="border-t border-slate-200 pt-6 text-center dark:border-slate-800">
          <div className="flex items-center justify-center gap-2">
            <Sparkles size={14} className="text-blue-500" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Campus Enrollment
            </p>
          </div>

          <p className="mt-2 text-[10px] text-slate-400">
            AI Face Recognition System
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Models & Workflows
          </p>
        </footer>*/}

      </div>
    </main>
  );
}
