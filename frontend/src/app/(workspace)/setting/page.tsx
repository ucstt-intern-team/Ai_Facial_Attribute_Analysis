
"use client";

import { useState } from "react";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  CircleHelp,
  Database,
  Fingerprint,
  Info,
  LockKeyhole,
  ScanFace,
  ShieldCheck,
  UserPlus,
  Video,
  Workflow,
} from "lucide-react";

/* --------------------------------
   SUPPORTED FACE MODELS
--------------------------------- */

const modelDetails = [
  {
    name: "Facenet512",
    dimension: "512 Dimensions",
    category: "Face embedding model",
    color: "blue",
    icon: Fingerprint,
    description:
      "Facenet512 converts a detected face into a 512-value feature vector, called a facial embedding.",
    how: [
      "Receive a face image.",
      "Process and align the detected face.",
      "Generate a 512-dimensional facial embedding.",
      "Compare embeddings using a distance metric.",
    ],
    uses: ["Face enrollment", "Face matching", "Video search"],
    advantages: [
      "Produces a 512-dimensional facial representation.",
      "Can be used for facial similarity comparison.",
      "Useful for face verification and matching workflows.",
    ],
    limitation:
      "Recognition quality depends on image quality, face alignment, lighting, and the comparison threshold.",
  },
  {
    name: "ArcFace",
    dimension: "512 Dimensions",
    category: "Face embedding model",
    color: "purple",
    icon: BrainCircuit,
    description:
      "ArcFace uses an angular-margin training objective and returns a facial feature vector that can be compared with another vector.",
    how: [
      "Receive a detected face image.",
      "Extract facial features through the recognition network.",
      "Generate a facial embedding.",
      "Compare the embedding with another facial representation.",
    ],
    uses: [
      "Face recognition",
      "Face verification",
      "Face matching",
      "Identity comparison",
    ],
    advantages: [
      "Designed to improve separation between identities.",
      "Produces discriminative facial representations.",
      "Can be used for verification and identification workflows.",
    ],
    limitation:
      "Performance depends on the trained model, image quality, preprocessing, and similarity threshold.",
  },
];

/* --------------------------------
   FOUR INDIVIDUAL WORKFLOWS
--------------------------------- */

const workflowDetails = [
  {
    title: "Face Enrollment",
    subtitle: "Capture poses and save a face profile",
    icon: UserPlus,
    color: "blue",
    steps: [
      {
        title: "Guided Capture",
        description: "The user captures the required forward, left, right, up, and down poses.",
      },
      {
        title: "Pose Check",
        description: "Face landmarks are checked against each requested head pose.",
      },
      {
        title: "Capture Validation",
        description: "The service validates the face position and capture before enrollment.",
      },
      {
        title: "Embedding Generation",
        description:
          "Each enabled Facenet512 or ArcFace model generates embeddings from aligned samples; three forward-facing captures are averaged for the saved profile.",
      },
      {
        title: "Save Profile",
        description:
          "The embeddings are saved to the profile linked to the signed-in account.",
      },
    ],
    output: "A face profile linked to the signed-in account, with embeddings for the enabled models.",
    model: "Face landmark pose checks with the enabled Facenet512 and/or ArcFace embedding models.",
  },
  {
    title: "Face Recognition",
    subtitle: "Detect and analyze faces in images",
    icon: ScanFace,
    color: "purple",
    steps: [
      {
        title: "Choose an Input",
        description: "Use a still image or the live camera analysis flow.",
      },
      {
        title: "Face Detection",
        description: "The detector locates one or more faces.",
      },
      {
        title: "Review Face Details",
        description: "Review each detected face, its capture quality, and available estimates.",
      },
      {
        title: "Facial Analysis",
        description:
          "The service estimates attributes such as age, expression, facial presentation, and skin shade.",
      },
      {
        title: "Display Results",
        description:
          "The system displays available analysis results for each face.",
      },
    ],
    output: "Detected faces, capture-quality details, and available attribute estimates. Live camera analysis also runs a basic blink check; uploaded images do not.",
    model: "Configured face detection, FaceMesh checks, and DeepFace attribute analysis.",
  },
  {
    title: "Face Matching",
    subtitle: "Compare your profile or search a group photo",
    icon: Fingerprint,
    color: "green",
    steps: [
      {
        title: "Select Faces",
        description:
          "Compare with your own enrolled profile, or upload a group photo and a separate reference photo.",
      },
      {
        title: "Face Detection",
        description: "Detect and extract the selected faces.",
      },
      {
        title: "Embedding Generation",
        description:
          "Generate embeddings with the enabled Facenet512 and/or ArcFace models.",
      },
      {
        title: "Similarity Comparison",
        description:
          "Calculate the distance or similarity between embeddings.",
      },
      {
        title: "Matching Result",
        description:
          "Apply the configured threshold and display the comparison result.",
      },
    ],
    output: "A similarity score and threshold-based result. Profile mode checks only the signed-in user's enrollment; group-photo mode compares only the two uploaded images.",
    model: "The enabled Facenet512 and/or ArcFace embedding models and their configured thresholds.",
  },
  {
    title: "Video Search",
    subtitle: "Search for a face in video frames",
    icon: Video,
    color: "orange",
    steps: [
      {
        title: "Upload Reference Face",
        description:
          "Select the face image that will be used as the search reference.",
      },
      {
        title: "Upload Video",
        description: "Choose the video to search.",
      },
      {
        title: "Frame Extraction",
        description: "Extract selected frames from the video.",
      },
      {
        title: "Face Detection",
        description: "Detect faces in the extracted video frames.",
      },
      {
        title: "Face Comparison",
        description:
          "Compare detected face embeddings with the reference face embedding.",
      },
      {
        title: "Display Matches",
        description:
          "Show possible matches and their video timestamps.",
      },
    ],
    output:
      "Possible face matches and corresponding video timestamps.",
    model: "FaceMesh face detection with the enabled Facenet512 and/or ArcFace embedding models.",
  },
];

/* --------------------------------
   COLOR STYLES
--------------------------------- */

const colorMap = {
  blue: {
    icon: "bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
    number: "bg-blue-600",
    active:
      "border-blue-500 bg-blue-50 dark:bg-blue-950/30",
    text: "text-blue-600 dark:text-blue-400",
  },
  purple: {
    icon: "bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400",
    number: "bg-purple-600",
    active:
      "border-purple-500 bg-purple-50 dark:bg-purple-950/30",
    text: "text-purple-600 dark:text-purple-400",
  },
  green: {
    icon: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    number: "bg-emerald-600",
    active:
      "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  orange: {
    icon: "bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400",
    number: "bg-orange-600",
    active:
      "border-orange-500 bg-orange-50 dark:bg-orange-950/30",
    text: "text-orange-600 dark:text-orange-400",
  },
};

type TabName = "models" | "workflow";

/* --------------------------------
   SETTINGS PAGE
--------------------------------- */

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabName>("models");

  const [expandedModel, setExpandedModel] = useState<number | null>(null);

  const [activeWorkflow, setActiveWorkflow] = useState(0);

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-6 text-slate-900 dark:bg-[#080f1c] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* PAGE INTRO */}

        <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#132c50] via-[#14243e] to-[#211c45] p-6 text-white shadow-sm sm:p-8 lg:p-10">
          <div className="absolute -right-20 -top-24 size-72 rounded-full bg-blue-500/20 blur-[90px]" />
          <div className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-purple-500/20 blur-[90px]" />

          <div className="relative">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider">
              <Info size={15} className="text-cyan-300" />
              FACEBRIDGE SYSTEM GUIDE
            </div>

            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
              Models and workflows
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
              Learn which face-embedding models the app supports and how enrollment, recognition, matching, and video search work. The backend settings determine which models are enabled.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-xs">
                <BrainCircuit size={17} className="text-purple-300" />
                Supported Models
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-xs">
                <Database size={17} className="text-emerald-300" />
                Face Embeddings
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-xs">
                <Workflow size={17} className="text-cyan-300" />
                Processing Workflows
              </div>
            </div>
          </div>
        </section>

        {/* QUICK OVERVIEW */}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: "Main Functions",
              value: "04",
              icon: Workflow,
              color: "text-blue-600",
            },
            {
              label: "Supported Models",
              value: "02",
              icon: BrainCircuit,
              color: "text-purple-600",
            },
            {
              label: "Embedding Size",
              value: "512-D",
              icon: Fingerprint,
              color: "text-emerald-600",
            },
            {
              label: "Enrollment Poses",
              value: "05",
              icon: Info,
              color: "text-orange-600",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <Icon size={21} className={item.color} />

                <p className="mt-3 text-xl font-bold">
                  {item.value}
                </p>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {item.label}
                </p>
              </div>
            );
          })}
        </section>

        {/* TWO TABS ONLY */}

        <section>
          <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">

            <button
              onClick={() => setActiveTab("models")}
              className={`rounded-xl px-4 py-3 text-xs font-semibold transition ${
                activeTab === "models"
                  ? "bg-blue-600 text-white shadow"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <span className="flex items-center gap-2">
                <BrainCircuit size={16} />
                Embedding Models
              </span>
            </button>

            <button
              onClick={() => setActiveTab("workflow")}
              className={`rounded-xl px-4 py-3 text-xs font-semibold transition ${
                activeTab === "workflow"
                  ? "bg-blue-600 text-white shadow"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <span className="flex items-center gap-2">
                <Workflow size={16} />
                How It Works
              </span>
            </button>

          </div>
        </section>

        {/* EMBEDDING MODELS */}

        {activeTab === "models" && (
          <section className="space-y-5">

            <div>
              <h2 className="text-xl font-bold sm:text-2xl">
                Supported Face Embedding Models
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Facenet512 and ArcFace are supported for enrollment and comparison. The backend configuration controls which models are active.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">

              {modelDetails.map((model, index) => {
                const Icon = model.icon;
                const expanded = expandedModel === index;
                const isBlue = model.color === "blue";

                return (
                  <article
                    key={model.name}
                    className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="p-5 sm:p-6">

                      {/* MODEL HEADER */}

                      <div className="flex items-start justify-between gap-3">

                        <div className="flex items-center gap-3">
                          <div
                            className={`flex size-12 items-center justify-center rounded-2xl ${
                              isBlue
                                ? "bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
                                : "bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400"
                            }`}
                          >
                            <Icon size={24} />
                          </div>

                          <div>
                            <h3 className="text-lg font-bold">
                              {model.name}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {model.category}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                            isBlue
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                              : "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300"
                          }`}
                        >
                          {model.dimension}
                        </span>

                      </div>

                      {/* DESCRIPTION */}

                      <p className="mt-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                        {model.description}
                      </p>

                      {/* MODEL WORKFLOW */}

                      <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">

                        <p className="text-xs font-bold">
                          How the model works
                        </p>

                        <div className="mt-3 space-y-3">

                          {model.how.map((step, stepIndex) => (
                            <div
                              key={stepIndex}
                              className="flex items-start gap-3"
                            >
                              <span
                                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                  isBlue
                                    ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                                    : "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300"
                                }`}
                              >
                                {stepIndex + 1}
                              </span>

                              <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
                                {step}
                              </p>
                            </div>
                          ))}

                        </div>
                      </div>

                      {/* EXPAND DETAILS */}

                      <button
                        onClick={() =>
                          setExpandedModel(expanded ? null : index)
                        }
                        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-xs font-semibold transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 ${
                          isBlue
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-purple-600 dark:text-purple-400"
                        }`}
                      >
                        {expanded
                          ? "Hide Model Details"
                          : "View Model Details"}

                        <ArrowRight
                          size={14}
                          className={`transition-transform ${
                            expanded ? "rotate-90" : ""
                          }`}
                        />
                      </button>

                      {expanded && (
                        <div className="mt-4 space-y-4">

                          <div>
                            <p className="text-xs font-bold">
                              Common Use Cases
                            </p>

                            <div className="mt-2 flex flex-wrap gap-2">
                              {model.uses.map((use) => (
                                <span
                                  key={use}
                                  className="rounded-full bg-slate-100 px-3 py-2 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                >
                                  {use}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-xs font-bold">
                              Advantages
                            </p>

                            <div className="mt-2 space-y-2">
                              {model.advantages.map((item) => (
                                <div
                                  key={item}
                                  className="flex items-start gap-2"
                                >
                                  <CheckCircle2
                                    size={14}
                                    className="mt-1 shrink-0 text-emerald-500"
                                  />

                                  <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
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

                            <p className="mt-2 text-xs leading-6 text-amber-900/80 dark:text-amber-200/80">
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

            {/* MODEL INFORMATION */}

            <div className="rounded-[20px] border border-blue-200 bg-blue-50 p-5 dark:border-blue-900/50 dark:bg-blue-950/20">

              <div className="flex items-start gap-3">
                <Info
                  size={20}
                  className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
                />

                <div>
                  <h3 className="text-sm font-bold text-blue-900 dark:text-blue-200">
                    Understanding the Model Selection
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-blue-900/80 dark:text-blue-200/80">
                    Facenet512 and ArcFace are embedding model options.
                    The actual model used by each operation is determined
                    by its backend configuration. Check the Python service
                    before treating either model as the active model for
                    a particular feature.
                  </p>
                </div>
              </div>

            </div>
          </section>
        )}

        {/* HOW EACH FUNCTION WORKS */}

        {activeTab === "workflow" && (
          <section className="space-y-5">

            <div>
              <h2 className="text-xl font-bold sm:text-2xl">
                How Each Function Works
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                These steps describe how FaceBridge processes each task.
              </p>
            </div>

            {/* FOUR WORKFLOW SELECTORS */}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

              {workflowDetails.map((workflow, index) => {
                const Icon = workflow.icon;
                const style =
                  colorMap[workflow.color as keyof typeof colorMap];

                return (
                  <button
                    key={workflow.title}
                    onClick={() => setActiveWorkflow(index)}
                    className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                      activeWorkflow === index
                        ? style.active
                        : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                    }`}
                  >
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${style.icon}`}
                    >
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-bold sm:text-sm">
                        {workflow.title}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                        View workflow
                      </p>
                    </div>
                  </button>
                );
              })}

            </div>

            {/* SELECTED WORKFLOW */}

            {(() => {
              const workflow = workflowDetails[activeWorkflow];

              const style =
                colorMap[workflow.color as keyof typeof colorMap];

              const Icon = workflow.icon;

              return (
                <div className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">

                  {/* WORKFLOW HEADER */}

                  <div className="flex items-center gap-3">

                    <div
                      className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${style.icon}`}
                    >
                      <Icon size={24} />
                    </div>

                    <div>
                      <h3 className="text-lg font-bold">
                        {workflow.title} Workflow
                      </h3>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {workflow.subtitle}
                      </p>
                    </div>

                  </div>

                  {/* PROCESSING STEPS */}

                  <div className="mt-7 space-y-3">

                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Processing Steps
                    </p>

                    {workflow.steps.map((step, index) => (
                      <div
                        key={step.title}
                        className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60"
                      >
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white ${style.number}`}
                        >
                          {index + 1}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold">
                            {step.title}
                          </h4>

                          <p className="mt-1 text-xs leading-6 text-slate-500 dark:text-slate-400">
                            {step.description}
                          </p>
                        </div>
                      </div>
                    ))}

                  </div>

                  {/* EXPECTED OUTPUT AND MODEL */}

                  <div className="mt-5 grid gap-4 md:grid-cols-2">

                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">

                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          size={18}
                          className="text-emerald-600"
                        />

                        <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                          Expected Output
                        </h4>
                      </div>

                      <p className="mt-2 text-xs leading-6 text-emerald-900/80 dark:text-emerald-200/80">
                        {workflow.output}
                      </p>

                    </div>

                    <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">

                      <div className="flex items-center gap-2">
                        <BrainCircuit
                          size={18}
                          className="text-blue-600"
                        />

                        <h4 className="text-sm font-bold text-blue-800 dark:text-blue-300">
                          Model / Technology
                        </h4>
                      </div>

                      <p className="mt-2 text-xs leading-6 text-blue-900/80 dark:text-blue-200/80">
                        {workflow.model}
                      </p>

                    </div>

                  </div>

                </div>
              );
            })()}

            {/* EMBEDDING EXPLANATION */}

            <div className="grid gap-4 md:grid-cols-2">

              <div className="rounded-[20px] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">

                <div className="flex items-center gap-3">

                  <div className="flex size-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                    <Database size={21} />
                  </div>

                  <h3 className="text-sm font-bold">
                    What is a Face Embedding?
                  </h3>

                </div>

                <p className="mt-3 text-xs leading-7 text-slate-600 dark:text-slate-300">
                  A face embedding is a numerical representation of
                  facial features. Instead of comparing two photos
                  pixel by pixel, the system compares their numerical
                  representations.
                </p>

              </div>

              <div className="rounded-[20px] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">

                <div className="flex items-center gap-3">

                  <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <Activity size={21} />
                  </div>

                  <h3 className="text-sm font-bold">
                    What is Similarity Distance?
                  </h3>

                </div>

                <p className="mt-3 text-xs leading-7 text-slate-600 dark:text-slate-300">
                  Similarity distance measures how close two facial
                  embeddings are. A configured threshold helps determine
                  whether two representations may belong to the same identity.
                </p>

              </div>

            </div>

          </section>
        )}

        {/* PRIVACY AND SECURITY */}

        <section className="overflow-hidden rounded-[22px] bg-[#13243d] p-6 text-white sm:p-8">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <LockKeyhole size={23} className="text-cyan-300" />
            </div>

            <div className="max-w-3xl">

              <p className="text-xs font-bold tracking-wider text-cyan-300">
                PRIVACY & SECURITY
              </p>

              <h2 className="mt-2 text-xl font-bold">
                Responsible Use of Facial Data
              </h2>

              <p className="mt-2 text-sm leading-7 text-slate-300">
                Facial data is sensitive personal information. Only use
                images with appropriate permission, protect stored
                embeddings, and restrict access to authorized users.
                Matching results are estimates. Review them carefully; they
                are not proof of a person's identity.
              </p>

            </div>

            <ShieldCheck
              size={54}
              strokeWidth={1}
              className="hidden shrink-0 text-white/25 sm:ml-auto sm:block"
            />

          </div>

        </section>

        {/* FOOTER */}

        <footer className="border-t border-slate-200 pt-5 text-center dark:border-slate-800">

          <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
            FaceBridge · Identity workspace
          </p>

          <p className="text-[10px] text-slate-400">
            Models and workflows overview
          </p>

        </footer>

      </div>
    </main>
  );
}
