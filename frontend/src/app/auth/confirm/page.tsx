import type { EmailOtpType } from "@supabase/supabase-js";
import ConfirmEmailLink from "@/components/auth/confirm-email-link";

type SearchParams = Promise<{
  token_hash?: string | string[];
  type?: string | string[];
  next?: string | string[];
}>;

const supportedTypes = new Set<EmailOtpType>(["invite", "recovery"]);
const APP_ORIGIN_FOR_LOCAL_URLS = "https://facebridge.invalid";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getSafeNextPath(value: string | undefined, type: EmailOtpType | null) {
  const fallback = type === "invite" ? "/reset-password?flow=invite" : "/reset-password";
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;

  try {
    const target = new URL(value, APP_ORIGIN_FOR_LOCAL_URLS);
    if (target.origin !== APP_ORIGIN_FOR_LOCAL_URLS) return fallback;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
}

export default async function ConfirmEmailLinkPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const nextValue = first(params.next);
  const typeValue = first(params.type);
  const inferredType = nextValue?.includes("flow=invite")
    ? "invite"
    : nextValue?.startsWith("/reset-password")
      ? "recovery"
      : null;
  const type = typeValue && supportedTypes.has(typeValue as EmailOtpType)
    ? typeValue as EmailOtpType
    : inferredType && supportedTypes.has(inferredType as EmailOtpType)
      ? inferredType as EmailOtpType
    : null;

  return (
    <ConfirmEmailLink
      tokenHash={first(params.token_hash) ?? ""}
      type={type}
      nextPath={getSafeNextPath(nextValue, type)}
    />
  );
}
