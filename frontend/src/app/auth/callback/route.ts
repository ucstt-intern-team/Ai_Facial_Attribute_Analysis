import { NextResponse, type NextRequest } from "next/server";
import { getAppOrigin } from "@/lib/app-origin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const APP_ORIGIN_FOR_LOCAL_URLS = "https://facebridge.invalid";

function getSafeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/reset-password";
  try {
    const target = new URL(value, APP_ORIGIN_FOR_LOCAL_URLS);
    if (target.origin !== APP_ORIGIN_FOR_LOCAL_URLS) return "/reset-password";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/reset-password";
  }
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const appOrigin = getAppOrigin(request);
  const code = requestUrl.searchParams.get("code");
  const nextPath = getSafeNextPath(requestUrl.searchParams.get("next"));

  if (code) {
    try {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(nextPath, appOrigin));
    } catch {
      // A failed or expired recovery code falls through to the reset screen.
    }
  }

  const errorUrl = new URL(nextPath, appOrigin);
  errorUrl.searchParams.set("error", "invalid-link");
  return NextResponse.redirect(errorUrl);
}
