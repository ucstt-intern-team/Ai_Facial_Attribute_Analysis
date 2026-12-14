import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const serviceUrl = process.env.FACE_SERVICE_URL;
  if (!serviceUrl) {
    return NextResponse.json({ error: "The Python face service is not configured." }, { status: 503 });
  }

  try {
    const payload = await request.json().catch(() => null) as { email?: unknown } | null;
    const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
    if (!email || email.length > 150 || !email.includes("@")) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const upstream = await fetch(`${serviceUrl.replace(/\/$/, "")}/face/challenge`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(forwardedFor ? { "X-Forwarded-For": forwardedFor } : {}),
      },
      body: JSON.stringify({ email }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const result = await upstream.json().catch(() => ({ detail: "The face service returned an invalid response." }));
    return NextResponse.json(result, { status: upstream.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not reach the Python face service. Make sure it is running." }, { status: 502 });
  }
}
