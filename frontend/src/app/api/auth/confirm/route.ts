import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const supportedTypes = new Set<EmailOtpType>(["invite", "recovery"]);

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as {
    tokenHash?: unknown;
    type?: unknown;
  } | null;
  const tokenHash = typeof body?.tokenHash === "string" ? body.tokenHash.trim() : "";
  const type = typeof body?.type === "string" ? body.type : "";

  if (!tokenHash || tokenHash.length > 512 || !supportedTypes.has(type as EmailOtpType)) {
    return NextResponse.json({ error: "This email link is incomplete. Ask for a new link and try again." }, { status: 400 });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });

    if (error) {
      return NextResponse.json({ error: "This link has expired or was already used. Ask for a new link and try again." }, { status: 400 });
    }

    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "We could not verify this link right now. Try again in a moment." }, { status: 503 });
  }
}
