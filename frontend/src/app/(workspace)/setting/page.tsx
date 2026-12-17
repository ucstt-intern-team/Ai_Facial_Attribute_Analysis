
"use client";

import { useState } from "react";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Cpu,
  Database,
  Eye,
  Fingerprint,
  Info,
  LockKeyhole,
  Scan,
  ScanFace,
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
    icon: Fingerprint,
    gradient: "from-blue-500 to-cyan-400",
    iconBg: "bg-blue-500/10 text-blue-500",
    description:
      "FaceNet512 converts a detected face into a 512-dimensional numerical representation called a facial embedding.",
    how: [
      "Receive a detected face image.",
      "Align and preprocess the face.",
      "Generate a 512-dimensional facial embedding.",
      "Compare embeddings using a distance metric.",
    ],
    uses: ["Face enrollment", "Face matching", "Face recognition", "Video search"],
    advantages: [
      "Produces 512-dimensional facial representations.",
      "Supports facial similarity comparison.",
      "Useful for face verification workflows.",
    ],
    limitation:
      "Recognition quality depends on image quality, face alignment, lighting and comparison thresholds.",
  },
  {
    name: "ArcFace",
    dimension: "512 Dimensions",
    category: "Face Embedding Model",
    type: "Recognition",
    icon: BrainCircuit,
    gradient: "from-purple-500 to-pink-400",
    iconBg: "bg-purple-500/10 text-purple-500",
    description:
      "ArcFace uses an angular-margin training objective to generate discriminative facial representations.",
    how: [
      "Receive a detected face image.",
      "Extract facial features.",
      "Generate a facial embedding.",
      "Compare the embedding with another representation.",
    ],
    uses: ["Face recognition", "Face verification", "Face matching"],
    advantages: [
      "Designed to improve separation between identities.",
      "Produces discriminative facial representations.",
      "Supports verification and identification workflows.",
    ],
    limitation:
      "Performance depends on the trained model, preprocessing, image quality and similarity threshold.",
  },
  {
    name: "DeepFace",
    dimension: "Framework",
    category: "Facial Attribute Analysis",
    type: "Analysis",
    icon: ScanFace,
    gradient: "from-cyan-500 to-blue-500",
    iconBg: "bg-cyan-500/10 text-cyan-500",
    description:
      "DeepFace is a facial analysis framework used to detect and analyze facial information through supported models.",
    how: [
      "Receive a face image.",
      "Detect and extract the face.",
      "Run configured facial analysis models.",
      "Return available analysis results.",
    ],
    uses: ["Age estimation", "Gender estimation", "Facial analysis", "Face verification"],
    advantages: [
      "Provides multiple facial analysis functions.",
      "Supports different recognition models.",
      "Can integrate with facial analysis workflows.",
    ],
    limitation:
      "Results depend on the selected models, detector, image quality and preprocessing.",
  },
  {
    name: "MediaPipe FaceMesh",
    dimension: "Facial Landmarks",
    category: "Face Landmark Detection",
    type: "Detection",
    icon: Scan,
    gradient: "from-emerald-500 to-teal-400",
    iconBg: "bg-emerald-500/10 text-emerald-500",
    description:
      "MediaPipe FaceMesh identifies facial landmarks to support facial geometry, alignment and pose-related processing.",
    how: [
      "Receive an image or camera frame.",
      "Detect facial landmarks.",
      "Analyze landmark positions.",
      "Use landmark information for pose-related checks.",
    ],
    uses: ["Facial landmarks", "Face alignment", "Pose checking", "Guided capture"],
    advantages: [
      "Provides detailed facial landmark information.",
      "Supports guided face capture.",
      "Useful for real-time facial processing.",
    ],
    limitation:
      "Landmark quality can be affected by occlusion, camera angle and image quality.",
  },
  {
    name: "ViT Face Expression",
    dimension: "Vision Transformer",
    category: "Emotion Recognition",
    type: "Emotion",
    icon: BrainCircuit,
    gradient: "from-orange-500 to-amber-400",
    iconBg: "bg-orange-500/10 text-orange-500",
    description:
      "A Vision Transformer model that analyzes facial images and predicts expression categories.",
    how: [
      "Receive a face image.",
      "Preprocess the image.",
      "Pass the image through the Vision Transformer.",
      "Return predicted expression labels and scores.",
    ],
    uses: ["Emotion recognition", "Expression classification"],
    advantages: [
      "Uses transformer-based image analysis.",
      "Provides expression classification scores.",
      "Supports facial expression classification.",
    ],
    limitation:
      "Predictions can be affected by lighting, image quality and expression variations.",
  },
  {
    name: "FER-2013 Emotion Model",
    dimension: "Custom CNN",
    category: "Emotion Classification",
    type: "Custom Model",
    icon: Activity,
    gradient: "from-pink-500 to-rose-400",
    iconBg: "bg-pink-500/10 text-pink-500",
    description:
      "A custom CNN emotion classification model trained using the FER-2013 dataset.",
    how: [
      "Receive a facial image.",
      "Resize and preprocess the image to 48 × 48.",
      "Pass the image through the trained CNN.",
      "Predict one of seven emotion categories.",
    ],
    uses: ["Emotion classification", "CNN experimentation"],
    advantages: [
      "Custom-trained using FER-2013.",
      "Predicts seven emotion categories.",
      "Can integrate into an emotion analysis service.",
    ],
    limitation:
      "Classification performance depends on training quality, dataset balance and image quality.",
  },
];

/* ==========================================
   WORKFLOW DETAILS
========================================== */

const workflowDetails = [
  {
    title: "Face Enrollment",
    subtitle: "Capture facial poses and create a face profile",
    icon: UserPlus,
    color: "blue",
    input: "Facial images captured through the guided enrollment process.",
    output:
      "A face profile linked to the signed-in account, containing embeddings for the enabled models.",
    model:
      "Facial landmark pose checks with enabled FaceNet512 and/or ArcFace embedding models.",
    steps: [
      {
        title: "Guided Capture",
        description:
          "The user captures the required forward, left, right, up and down poses.",
      },
      {
        title: "Pose Check",
        description:
          "Facial landmarks are checked against each requested head pose.",
      },
      {
        title: "Capture Validation",
        description:
          "The service validates face position and capture quality.",
      },
      {
        title: "Embedding Generation",
        description:
          "Each enabled FaceNet512 or ArcFace model generates embeddings from aligned samples.",
      },
      {
        title: "Save Profile",
        description:
          "The generated embeddings are saved to the profile linked to the signed-in account.",
      },
    ],
  },
  {
    title: "Face Recognition",
    subtitle: "Detect and analyze faces in images",
    icon: ScanFace,
    color: "purple",
    input: "Uploaded facial images or live camera input.",
    output:
      "Detected faces, capture-quality details and available facial attribute estimates.",
    model:
      "Configured face detection, FaceMesh checks, DeepFace attribute analysis and the configured emotion model.",
    steps: [
      {
        title: "Choose an Input",
        description:
          "Use a still image or the live camera analysis flow.",
      },
      {
        title: "Face Detection",
        description:
          "The detector locates one or more faces in the input image.",
      },
      {
        title: "Review Face Details",
        description:
          "Review each detected face, its capture quality and available estimates.",
      },
      {
        title: "Facial Analysis",
        description:
          "The service estimates available attributes such as age, gender, expression and skin shade.",
      },
      {
        title: "Display Results",
        description:
          "The system displays available analysis results for each detected face.",
      },
    ],
  },
  {
    title: "Face Matching",
    subtitle: "Compare an enrolled profile or search a group photo",
    icon: Fingerprint,
    color: "green",
    input: "An enrolled face profile or uploaded reference images.",
    output:
      "A similarity score and threshold-based matching result.",
    model:
      "Enabled FaceNet512 and/or ArcFace embedding models with their configured thresholds.",
    steps: [
      {
        title: "Select Faces",
        description:
          "Compare with an enrolled profile or upload a group photo and a separate reference photo.",
      },
      {
        title: "Face Detection",
        description:
          "Detect and extract the selected faces.",
      },
      {
        title: "Embedding Generation",
        description:
          "Generate embeddings using the enabled FaceNet512 and/or ArcFace models.",
      },
      {
        title: "Similarity Comparison",
        description:
          "Calculate the distance or similarity between facial embeddings.",
      },
      {
        title: "Matching Result",
        description:
          "Apply the configured threshold and display the comparison result.",
      },
    ],
  },
  {
    title: "Video Search",
    subtitle: "Search for a face across video frames",
    icon: Video,
    color: "orange",
    input: "A reference face image and an uploaded video.",
    output:
      "Possible face matches and corresponding video timestamps.",
    model:
      "FaceMesh face detection with enabled FaceNet512 and/or ArcFace embedding models.",
    steps: [
      {
        title: "Upload Reference Face",
        description:
          "Select the face image used as the search reference.",
      },
      {
        title: "Upload Video",
        description:
          "Choose the video that needs to be searched.",
      },
      {
        title: "Frame Extraction",
        description:
          "Extract selected frames from the uploaded video.",
      },
      {
        title: "Face Detection",
        description:
          "Detect faces in the extracted video frames.",
      },
      {
        title: "Face Comparison",
        description:
          "Compare detected face embeddings with the reference embedding.",
      },
      {
        title: "Display Matches",
        description:
          "Show possible matches and their corresponding video timestamps.",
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

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabName>("models");
  const [expandedModel, setExpandedModel] = useState<number | null>(null);
  const [activeWorkflow, setActiveWorkflow] = useState(0);

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-6 text-slate-900 dark:bg-[#080e1a] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* PAGE HEADER */}

        <section className="relative overflow-hidden rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="absolute -right-10 -top-10 size-48 rounded-full bg-blue-100/60 blur-3xl dark:bg-blue-500/10" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-2 text-[10px] font-bold tracking-widest text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <Sparkles size={14} />
                FACEBRIDGE AI TECHNOLOGY
              </div>

              <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                System Overview
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 dark:text-slate-400">
                Explore the AI technologies and processing workflows
                behind the FaceBridge facial recognition system.
              </p>
            </div>

            <div className="hidden size-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-50 to-purple-50 text-blue-600 dark:from-blue-500/10 dark:to-purple-500/10 dark:text-blue-400 sm:flex">
              <BrainCircuit size={40} strokeWidth={1.5} />
            </div>
          </div>
        </section>

        {/* STATISTICS */}

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: "Technologies",
              value: "06",
              description: "Models and frameworks",
              icon: BrainCircuit,
              color: "text-blue-500",
              bg: "bg-blue-500/10",
            },
            {
              label: "Main Functions",
              value: "04",
              description: "Core workflows",
              icon: Workflow,
              color: "text-purple-500",
              bg: "bg-purple-500/10",
            },
            {
              label: "Embedding Size",
              value: "512-D",
              description: "FaceNet512 / ArcFace",
              icon: Database,
              color: "text-emerald-500",
              bg: "bg-emerald-500/10",
            },
            {
              label: "Capture Poses",
              value: "05",
              description: "Guided enrollment",
              icon: Eye,
              color: "text-orange-500",
              bg: "bg-orange-500/10",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-[20px] border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className={`flex size-11 items-center justify-center rounded-xl ${item.bg}`}>
                  <Icon size={22} className={item.color} />
                </div>

                <h3 className="mt-4 text-2xl font-bold">
                  {item.value}
                </h3>

                <p className="mt-1 text-sm font-semibold">
                  {item.label}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* SYSTEM EXPLORER */}

        <section>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">
                System Explorer
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Explore technologies and system workflows.
              </p>
            </div>

            <div className="flex rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <button
                onClick={() => setActiveTab("models")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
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
                className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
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
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Layers3 size={20} className="text-blue-500" />
                  <h2 className="text-xl font-bold sm:text-2xl">
                    AI Models & Technologies
                  </h2>
                </div>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Explore the technologies used for facial recognition,
                  landmark detection, facial analysis and emotion classification.
                </p>
              </div>

              <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300">
                06 Technologies
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {modelDetails.map((model, index) => {
                const Icon = model.icon;
                const expanded = expandedModel === index;

                return (
                  <article
                    key={model.name}
                    className="group overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className={`h-1 bg-gradient-to-r ${model.gradient}`} />

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${model.iconBg}`}>
                            <Icon size={23} />
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-base font-bold">
                              {model.name}
                            </h3>
                            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                              {model.category}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1.5 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {model.dimension}
                        </span>
                      </div>

                      <div className="mt-4">
                        <span className={`bg-gradient-to-r ${model.gradient} bg-clip-text text-[10px] font-bold text-transparent`}>
                          {model.type}
                        </span>
                      </div>

                      <p className="mt-4 min-h-[72px] text-xs leading-6 text-slate-600 dark:text-slate-300">
                        {model.description}
                      </p>

                      <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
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

                      <button
                        onClick={() => setExpandedModel(expanded ? null : index)}
                        className="mt-4 flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-xs font-semibold transition hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <span className="text-blue-600 dark:text-blue-400">
                          {expanded ? "Hide details" : "Explore model details"}
                        </span>

                        <ChevronDown
                          size={16}
                          className={`text-blue-500 transition-transform ${expanded ? "rotate-180" : ""}`}
                        />
                      </button>

                      {expanded && (
                        <div className="mt-5 space-y-5 border-t border-slate-100 pt-5 dark:border-slate-800">
                          <div>
                            <p className="text-xs font-bold">
                              Common Applications
                            </p>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {model.uses.map((use) => (
                                <span
                                  key={use}
                                  className="rounded-lg bg-blue-50 px-3 py-2 text-[10px] font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                                >
                                  {use}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-xs font-bold">
                              Key Advantages
                            </p>

                            <div className="mt-3 space-y-2">
                              {model.advantages.map((item) => (
                                <div key={item} className="flex items-start gap-2">
                                  <CheckCircle2
                                    size={14}
                                    className="mt-0.5 shrink-0 text-emerald-500"
                                  />
                                  <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                                    {item}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                            <p className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                              <CircleHelp size={15} />
                              Limitations
                            </p>

                            <p className="mt-2 text-[11px] leading-6 text-amber-900/80 dark:text-amber-200/80">
                              {model.limitation}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="rounded-[20px] border border-blue-200 bg-blue-50/70 p-5 dark:border-blue-900/50 dark:bg-blue-950/20">
              <div className="flex items-start gap-3">
                <Info size={20} className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400" />

                <div>
                  <h3 className="text-sm font-bold text-blue-900 dark:text-blue-200">
                    Understanding the AI Technologies
                  </h3>

                  <p className="mt-2 text-xs leading-7 text-blue-900/80 dark:text-blue-200/80">
                    FaceNet512 and ArcFace generate facial embeddings.
                    DeepFace provides a facial analysis framework.
                    MediaPipe FaceMesh handles facial landmarks.
                    ViT Face Expression and the custom FER-2013 CNN
                    are emotion classification implementations.
                    The actual model used by each feature depends on
                    backend configuration.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ==================================
            WORKFLOWS - CLEAN DESIGN
        ================================== */}

        {activeTab === "workflow" && (
          <section className="space-y-7">

            {/* MINIMAL WORKFLOW HERO */}

            <div className="relative overflow-hidden rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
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
                    How FaceBridge Works
                  </h2>

                  <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">
                    Explore how FaceBridge processes facial data through
                    enrollment, recognition, matching and video search.
                    Follow each processing stage to understand how
                    the system works.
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
                  Choose a system function to explore its process.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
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

                  <div className="border-b border-slate-100 p-6 dark:border-slate-800 sm:p-8">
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

                  <div className="p-5 sm:p-8">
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

                    <div className="mt-8 grid gap-4 md:grid-cols-3">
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

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[22px] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
                    <Fingerprint size={22} />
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
                  A face embedding is a numerical representation of facial
                  features. The system compares these representations instead
                  of comparing images pixel by pixel.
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
                  Similarity distance measures how close two facial embeddings
                  are. A configured threshold determines whether the comparison
                  meets the system's matching criteria.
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
                  Facial data should be processed with appropriate permission
                  and security controls. Facial matching and attribute
                  predictions are estimates and should not be treated as
                  definitive identity verification.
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
                Facial data is sensitive personal information. Only use
                images with appropriate permission, protect stored embeddings
                and restrict access to authorized users. Facial analysis
                and matching results are estimates and should not be treated
                as definitive proof of a person's identity.
              </p>
            </div>

            <ShieldCheck
              size={48}
              strokeWidth={1.3}
              className="hidden shrink-0 text-emerald-500/40 sm:ml-auto sm:block"
            />
          </div>
        </section>

        {/* FOOTER */}

        <footer className="border-t border-slate-200 pt-6 text-center dark:border-slate-800">
          <div className="flex items-center justify-center gap-2">
            <Sparkles size={14} className="text-blue-500" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              FaceBridge
            </p>
          </div>

          <p className="mt-2 text-[10px] text-slate-400">
            AI Facial Recognition & Analysis System
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Models and Workflows Overview
          </p>
        </footer>

      </div>
    </main>
  );
}
