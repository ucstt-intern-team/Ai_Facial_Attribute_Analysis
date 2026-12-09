import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_TOTAL_BYTES = 24 * 1024 * 1024;
const acceptedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function getAdminContext() {
  const supabase = await createServerSupabaseClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") {
    return { response: json({ error: "Sign in to run model benchmarks." }, 401) };
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role")
    .eq("auth_user_id", userId)
    .maybeSingle();
  if (profileError || profile?.role !== "admin") {
    return { response: json({ error: "Only administrators can run model benchmarks." }, 403) };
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

function getSingleText(form: FormData, key: string): string | null {
  const value = form.get(key);
  return typeof value === "string" ? value : null;
}

function validateFiles(files: FormDataEntryValue[]): { files?: File[]; error?: string } {
  if (!files.length || files.some((file) => !(file instanceof File))) {
    return { error: "Choose the benchmark image files first." };
  }
  const imageFiles = files as File[];
  let totalBytes = 0;
  for (const file of imageFiles) {
    if (!acceptedImageTypes.has(file.type)) return { error: "Use JPEG, PNG, or WebP benchmark images." };
    if (!file.size || file.size > MAX_IMAGE_BYTES) return { error: "Each benchmark image must be no larger than 6 MB." };
    totalBytes += file.size;
  }
  if (totalBytes > MAX_TOTAL_BYTES) return { error: "The benchmark upload must be no larger than 24 MB total." };
  return { files: imageFiles };
}

export async function GET() {
  try {
    const context = await getAdminContext();
    if ("response" in context) return context.response;

    const { data, error } = await context.admin
      .from("face_model_benchmark_runs")
      .select("id,page,sample_count,result_data,created_at")
      .order("created_at", { ascending: false })
      .limit(8);
    if (error) return json({ error: "Could not load benchmark history. Run the updated supabase/setup.sql." }, 503);
    return json({ runs: data ?? [] });
  } catch {
    return json({ error: "Could not load model benchmark history." }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const context = await getAdminContext();
    if ("response" in context) return context.response;

    const benchmarkKey = process.env.FACE_BENCHMARK_API_KEY;
    const serviceUrl = process.env.FACE_SERVICE_URL;
    if (!benchmarkKey || !serviceUrl) {
      return json({ error: "Set FACE_BENCHMARK_API_KEY and FACE_SERVICE_URL in .env, then restart both services." }, 503);
    }

    const incoming = await request.formData();
    const page = getSingleText(incoming, "page");
    const outbound = new FormData();
    let imageFiles: File[];
    let sampleCount: number;
    let endpoint: string;

    if (page === "recognition") {
      const validation = validateFiles(incoming.getAll("images"));
      if (!validation.files) return json({ error: validation.error }, 400);
      imageFiles = validation.files;
      const expectedFaceCounts = getSingleText(incoming, "expected_face_counts");
      const detectorBackends = getSingleText(incoming, "detector_backends");
      if (!expectedFaceCounts || !detectorBackends) return json({ error: "Add face-count labels and select detector models." }, 400);
      outbound.append("expected_face_counts", expectedFaceCounts);
      outbound.append("detector_backends", detectorBackends);
      imageFiles.forEach((file) => outbound.append("images", file, file.name));
      sampleCount = imageFiles.length;
      endpoint = "/benchmark/recognition";
    } else if (page === "identity") {
      const validation = validateFiles(incoming.getAll("pair_images"));
      if (!validation.files) return json({ error: validation.error }, 400);
      imageFiles = validation.files;
      const pairLabels = getSingleText(incoming, "pair_labels");
      const embeddingModels = getSingleText(incoming, "embedding_models");
      if (!pairLabels || !embeddingModels) return json({ error: "Add identity labels and select embedding models." }, 400);
      outbound.append("pair_labels", pairLabels);
      outbound.append("embedding_models", embeddingModels);
      imageFiles.forEach((file) => outbound.append("pair_images", file, file.name));
      try {
        const labels = JSON.parse(pairLabels) as unknown;
        if (!Array.isArray(labels)) return json({ error: "Identity pair labels are invalid." }, 400);
        sampleCount = labels.length;
      } catch {
        return json({ error: "Identity pair labels are invalid." }, 400);
      }
      endpoint = "/benchmark/identity";
    } else {
      return json({ error: "Select a supported benchmark page." }, 400);
    }

    const upstream = await fetch(`${serviceUrl.replace(/\/+$/, "")}${endpoint}`, {
      method: "POST",
      headers: { "X-Benchmark-Key": benchmarkKey },
      body: outbound,
      cache: "no-store",
      signal: AbortSignal.timeout(300_000),
    });
    const payload: unknown = await upstream.json().catch(() => null);
    if (!upstream.ok || !payload || typeof payload !== "object" || (payload as Record<string, unknown>).success !== true) {
      const detail = payload && typeof payload === "object" ? (payload as Record<string, unknown>).detail : null;
      const status = upstream.ok ? 502 : upstream.status;
      return json({ error: typeof detail === "string" ? detail : "The Python model benchmark failed." }, status);
    }

    const { data: savedRun, error: saveError } = await context.admin
      .from("face_model_benchmark_runs")
      .insert({
        page,
        created_by: context.userId,
        sample_count: sampleCount,
        result_data: payload,
      })
      .select("id,page,sample_count,result_data,created_at")
      .single();

    return json({
      result: payload,
      run: savedRun ?? null,
      historySaved: !saveError,
      historyWarning: saveError ? "The comparison completed, but its summary could not be saved. Run the updated supabase/setup.sql to enable history." : null,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return json({ error: "The benchmark timed out. Reduce the number or size of sample images and try again." }, 504);
    }
    return json({ error: "Could not run the model benchmark. Check that the Python face service is running." }, 502);
  }
}
