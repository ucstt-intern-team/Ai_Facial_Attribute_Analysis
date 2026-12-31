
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
  Workflow,
  Zap,
  Layers3,
  GraduationCap,
} from "lucide-react";

/* ==========================================
   AI MODELS
========================================== */

const modelDetails = [
  {
    name: "FaceNet512",
    dimension: "512 Dimensions",
    category: "Face Recognition Technology Model",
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
    category: "Face Recognition Technology Model",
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
      "Framework support for face verification and FaceNet512 / ArcFace embedding workflows.",
    how: [
      "Receive a face image.",
      "Prepare and analyze the detected face.",
      "Generate FaceNet512 / ArcFace embeddings.",
      "Return face verification results and embeddings.",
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
      "Detects facial landmarks to support face alignment, pose checks and image validation.",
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
      "Handles image processing, face cropping, resizing and alignment.",
    how: [
      "Read and prepare input images.",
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
    title: "Student Registration",
    subtitle: "Register students and create complete profiles",
    icon: UserPlus,
    color: "blue",
    input: "Student personal details, academic information and registration documents.",
    output: "A new student record with registration details and an enrolled face profile, when required.",
    model:
      "Registration form validation, student record management and face enrollment using FaceMesh and FaceNet512 / ArcFace.",
    steps: [
      {
        title: "Enter Student Information",
        description:
          "Provide the student's personal details, contact information and academic information.",
      },
      {
        title: "Validate Registration Details",
        description:
          "Check required fields and verify that the submitted information is complete.",
      },
      {
        title: "Capture Student Face",
        description:
          "Capture the required face images and check image quality and head position for face enrollment.",
      },
      {
        title: "Create Student Profile",
        description:
          "Generate face embeddings when face enrollment is enabled and associate them with the student profile.",
      },
      {
        title: "Save Registration",
        description:
          "Save the student's registration information in the student records.",
      },
    ],
  },
  {
    title: "Student Record Management",
    subtitle: "View, search and manage student information",
    icon: Database,
    color: "purple",
    input: "Student details, registration records or a search query.",
    output:
      "Organized student information and the selected student's registration record.",
    model:
      "Student database queries, record validation and role-based access to student information.",
    steps: [
      {
        title: "Access Student Registry",
        description:
          "Open the student registry to view the available student records.",
      },
      {
        title: "Search Student Records",
        description:
          "Find a student using available information such as student ID or name.",
      },
      {
        title: "Review Student Details",
        description:
          "View the student's personal, contact and academic information.",
      },
      {
        title: "Manage Registration Information",
        description:
          "Review or update permitted student details and registration information.",
      },
      {
        title: "Display Updated Records",
        description:
          "Show the selected student record and its current information.",
      },
    ],
  },
  {
    title: "Student Face Recognition",
    subtitle: "Find an enrolled student using a face image",
    icon: ScanSearch,
    color: "green",
    input: "A reference face image or a live camera capture.",
    output:
      "A possible student match with the corresponding stored student information.",
    model:
      "RetinaFace / supported face detector, FaceNet512 or ArcFace embeddings, and similarity thresholds.",
    steps: [
      {
        title: "Choose a Face Image",
        description:
          "Upload a reference image or use the camera to capture the student's face.",
      },
      {
        title: "Detect the Face",
        description:
          "Locate the face in the image and prepare the face region for comparison.",
      },
      {
        title: "Generate Face Recognition Technology",
        description:
          "Extract a numerical face representation using the configured recognition model.",
      },
      {
        title: "Compare with Enrolled Profiles",
        description:
          "Compare the reference embedding with face profiles stored for registered students.",
      },
      {
        title: "Display Student Match",
        description:
          "Show the possible match and the associated student record when the similarity meets the configured threshold.",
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
                SMART STUDENT REGISTRATION TECHNOLOGY
              </div>

              <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                System Overview
              </h1>

              <p className="mt-3 w-full max-w-2xl text-xs leading-6 text-slate-300 min-[480px]:text-sm sm:leading-7">
                Explore the technologies and workflows that support student registration, student record management and student face recognition.
              </p>
            </div>

            {/* STUDENT REGISTRATION ILLUSTRATION */}
            <div
              aria-hidden="true"
              className="relative hidden size-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-blue-500/20 via-cyan-400/10 to-indigo-500/20 shadow-inner shadow-blue-300/10 md:flex lg:size-24"
            >
              <GraduationCap
                size={46}
                strokeWidth={1.5}
                className="text-cyan-200"
              />
              <span className="absolute bottom-3 right-3 size-2 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.8)]" />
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
                value: "03",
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
                label: "Student Records",
                value: "SSRS",
                description: "Centralized information",
                icon: Database,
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
                  Key technologies used by SSRS.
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
                    How SSRS Works
                  </h2>

                  <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">
                    Three core processes: student registration, student record management and student face recognition.
                  </p>
                </div>

                <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    { value: "01", label: "Student Registration", color: "text-blue-600" },
                    { value: "02", label: "Student Records", color: "text-purple-600" },
                    { value: "03", label: "Face Search", color: "text-emerald-600" },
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

              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3">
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
                      Face Recognition Technology
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Identity representation
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-7 text-slate-500 dark:text-slate-400">
                  A numerical representation generated from a face image to compare it with enrolled student profiles.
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
                      Student Face Matching
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Facial matching process
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-7 text-slate-500 dark:text-slate-400">
                  Compares a captured face with enrolled student profiles using a configured similarity threshold.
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
                  Responsible Student Data Processing
                </h4>

                <p className="mt-2 text-[11px] leading-6 text-amber-900/80 dark:text-amber-200/80">
                  Protect student information and restrict access to authorized users. Face matching results should be reviewed before taking administrative action.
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
                Student Information Privacy & Security
              </h2>

              <p className="mt-2 text-xs leading-7 text-slate-500 dark:text-slate-400">
                Protect student records, use face recognition only for authorized purposes and limit access to approved staff.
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
              SSRS
            </p>
          </div>

          <p className="mt-2 text-[10px] text-slate-400">
            Smart Student Registration System
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Models & Workflows
          </p>
        </footer>*/}

      </div>
    </main>
  );
}
