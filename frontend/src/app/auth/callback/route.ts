import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function getAppOrigin(request: NextRequest) {
  const configuredUrl = process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;

  if (configuredUrl) {
    try {
      return new URL(configuredUrl).origin;
    } catch {
      // Fall back to the request origin if the app URL is malformed.
    }
  }

  return new URL(request.url).origin;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const appOrigin = getAppOrigin(request);
  const code = requestUrl.searchParams.get("code");

  if (code) {
    try {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL("/reset-password", appOrigin));
    } catch {
      // A failed or expired recovery code falls through to the reset screen.
    }
  }

  return NextResponse.redirect(new URL("/reset-password?error=invalid-link", appOrigin));
}
