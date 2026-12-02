import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    if (!email || email.length > 254 || !email.includes("@")) {
      return NextResponse.json({ error: "Enter the email address for the enrolled face profile." }, { status: 400 });
    }

    const serviceUrl = process.env.FACE_SERVICE_URL;
    if (!serviceUrl) return NextResponse.json({ error: "The Python face service is not configured." }, { status: 503 });

    const upstream = await fetch(`${serviceUrl.replace(/\/$/, "")}/face/verify`, {
      method: "POST",
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(300_000),
    });
    const verification = await upstream.json().catch(() => ({})) as { error?: string; detail?: string; verified?: boolean; auth_user_id?: string };
    if (!upstream.ok || !verification.verified || !verification.auth_user_id) {
      const message = verification.detail || verification.error || "Face verification could not be completed.";
      return NextResponse.json({ error: message }, { status: upstream.status || 401 });
    }

    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!projectUrl || !serviceKey) {
      return NextResponse.json({ error: "The server-only Supabase key is not configured." }, { status: 503 });
    }

    const admin = createClient(projectUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: account, error: accountError } = await admin.auth.admin.getUserById(verification.auth_user_id);
    if (accountError || !account.user?.email || account.user.email.toLowerCase() !== email) {
      return NextResponse.json({ error: "Face verification could not be completed." }, { status: 401 });
    }

    const { data: link, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: account.user.email,
    });
    const tokenHash = link?.properties?.hashed_token;
    if (linkError || !tokenHash) {
      return NextResponse.json({ error: "Could not create a sign-in session. Use email and password instead." }, { status: 503 });
    }

    return NextResponse.json({ email: account.user.email, tokenHash, type: link.properties.verification_type });
  } catch {
    return NextResponse.json({ error: "Face verification could not be completed. Try email and password or restart the face check." }, { status: 502 });
  }
}
