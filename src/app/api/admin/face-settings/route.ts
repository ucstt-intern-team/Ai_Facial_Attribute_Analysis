import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const detectorBackends = ["ensemble", "retinaface", "mediapipe", "opencv"] as const;
const embeddingModels = ["Facenet512", "ArcFace"] as const;

type SettingsInput = {
  recognition_detector_backend: string;
  recognition_min_face_confidence: number;
  quality_good_min: number;
  quality_fair_min: number;
  landmark_detection_confidence: number;
  blink_min_open_ratio: number;
  blink_open_ratio_multiplier: number;
  blink_closed_ratio_multiplier: number;
  forward_yaw_tolerance: number;
  forward_pitch_tolerance: number;
  side_yaw_min: number;
  vertical_pitch_min: number;
  embedding_models: string[];
  facenet512_threshold: number;
  arcface_threshold: number;
};

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function getAdminContext() {
  const supabase = await createServerSupabaseClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") {
    return { response: json({ error: "Sign in to manage face settings." }, 401) };
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role")
    .eq("auth_user_id", userId)
    .maybeSingle();
  if (profileError || profile?.role !== "admin") {
    return { response: json({ error: "Only administrators can manage face settings." }, 403) };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return { response: json({ error: "Server-side Supabase credentials are not configured." }, 503) };
  }

  const admin = createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return { admin, userId };
}

function isNumberInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function validateSettings(value: unknown): { settings?: SettingsInput; error?: string } {
  if (!value || typeof value !== "object") return { error: "Invalid settings request." };
  const input = value as Record<string, unknown>;

  if (typeof input.recognition_detector_backend !== "string" || !detectorBackends.includes(input.recognition_detector_backend as typeof detectorBackends[number])) {
    return { error: "Choose a supported recognition detector." };
  }
  if (!isNumberInRange(input.recognition_min_face_confidence, 0, 1)) return { error: "Detection confidence must be between 0 and 1." };
  if (!Number.isInteger(input.quality_good_min) || !isNumberInRange(input.quality_good_min, 1, 100)) return { error: "The Good quality score must be from 1 to 100." };
  if (!Number.isInteger(input.quality_fair_min) || !isNumberInRange(input.quality_fair_min, 0, 99) || input.quality_fair_min >= (input.quality_good_min as number)) {
    return { error: "The Fair quality score must be lower than the Good score." };
  }
  if (!isNumberInRange(input.landmark_detection_confidence, 0, 1)) return { error: "Landmark confidence must be between 0 and 1." };
  if (!isNumberInRange(input.blink_min_open_ratio, 0.001, 1)) return { error: "The minimum open-eye ratio must be greater than 0 and no more than 1." };
  if (!isNumberInRange(input.blink_open_ratio_multiplier, 0.001, 1) || !isNumberInRange(input.blink_closed_ratio_multiplier, 0.001, 1) || input.blink_closed_ratio_multiplier >= input.blink_open_ratio_multiplier) {
    return { error: "The closed-eye ratio must be lower than the open-eye ratio; both must be no more than 1." };
  }
  for (const key of ["forward_yaw_tolerance", "forward_pitch_tolerance", "side_yaw_min", "vertical_pitch_min"] as const) {
    if (!isNumberInRange(input[key], 0.001, 0.5)) return { error: "Pose thresholds must be greater than 0 and no more than 0.5." };
  }

  if (!Array.isArray(input.embedding_models) || input.embedding_models.length === 0 || input.embedding_models.some((model) => typeof model !== "string" || !embeddingModels.includes(model as typeof embeddingModels[number]))) {
    return { error: "Select at least one supported face embedding model." };
  }
  if (new Set(input.embedding_models).size !== input.embedding_models.length) return { error: "Each face model can only be selected once." };
  if (!isNumberInRange(input.facenet512_threshold, 0.001, 1.5) || !isNumberInRange(input.arcface_threshold, 0.001, 1.5)) {
    return { error: "Embedding distance thresholds must be greater than 0 and no more than 1.5." };
  }

  return {
    settings: {
      recognition_detector_backend: input.recognition_detector_backend,
      recognition_min_face_confidence: input.recognition_min_face_confidence,
      quality_good_min: input.quality_good_min as number,
      quality_fair_min: input.quality_fair_min as number,
      landmark_detection_confidence: input.landmark_detection_confidence,
      blink_min_open_ratio: input.blink_min_open_ratio,
      blink_open_ratio_multiplier: input.blink_open_ratio_multiplier,
      blink_closed_ratio_multiplier: input.blink_closed_ratio_multiplier,
      forward_yaw_tolerance: input.forward_yaw_tolerance as number,
      forward_pitch_tolerance: input.forward_pitch_tolerance as number,
      side_yaw_min: input.side_yaw_min as number,
      vertical_pitch_min: input.vertical_pitch_min as number,
      embedding_models: input.embedding_models as string[],
      facenet512_threshold: input.facenet512_threshold,
      arcface_threshold: input.arcface_threshold,
    },
  };
}

export async function GET() {
  try {
    const context = await getAdminContext();
    if ("response" in context) return context.response;
    const { data, error } = await context.admin
      .from("face_system_settings")
      .select("*")
      .eq("id", true)
      .single();
    if (error || !data) return json({ error: "Face settings are not initialized. Run the updated supabase/setup.sql first." }, 503);
    return json({ settings: data });
  } catch {
    return json({ error: "Could not load face settings." }, 500);
  }
}

export async function PUT(request: Request) {
  try {
    const context = await getAdminContext();
    if ("response" in context) return context.response;

    const validation = validateSettings(await request.json().catch(() => null));
    if (!validation.settings) return json({ error: validation.error ?? "Invalid settings request." }, 400);

    const { data, error } = await context.admin
      .from("face_system_settings")
      .upsert({
        id: true,
        ...validation.settings,
        updated_at: new Date().toISOString(),
        updated_by: context.userId,
      }, { onConflict: "id" })
      .select("*")
      .single();
    if (error || !data) return json({ error: "Could not save face settings. Confirm the updated SQL setup has been run." }, 500);
    return json({ settings: data, message: "Face settings saved. The Python service will apply them within about 10 seconds." });
  } catch {
    return json({ error: "Could not save face settings." }, 500);
  }
}
