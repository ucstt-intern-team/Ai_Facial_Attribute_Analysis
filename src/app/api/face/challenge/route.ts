import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  const serviceUrl = process.env.FACE_SERVICE_URL;
  if (!serviceUrl) return NextResponse.json({ error: "The Python face service is not configured." }, { status: 503 });

  try {
    const upstream = await fetch(`${serviceUrl.replace(/\/$/, "")}/face/challenge`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const body = await upstream.json().catch(() => ({ error: "The face service returned an invalid response." }));
    return NextResponse.json(body, { status: upstream.status });
  } catch {
    return NextResponse.json({ error: "Could not reach the Python face service." }, { status: 502 });
  }
}
