const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function firstHeaderValue(value: string | null) {
  return value?.split(",")[0]?.trim() || "";
}

function hostName(host: string) {
  try {
    return new URL(`http://${host}`).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function getConfiguredOrigin() {
  const value = process.env.APP_BASE_URL;
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
  } catch {
    // Ignore malformed configuration and use the request host below.
  }
  return null;
}

/** Resolve the public app origin when the app is behind ngrok or another proxy. */
export function getAppOrigin(request: Request) {
  const requestUrl = new URL(request.url);
  const browserOrigin = firstHeaderValue(request.headers.get("origin"));
  if (browserOrigin) {
    try {
      const origin = new URL(browserOrigin);
      if (origin.hostname.toLowerCase().endsWith(".ngrok-free.dev")) return origin.origin;
    } catch {
      // Ignore malformed Origin headers.
    }
  }

  const forwardedHost = firstHeaderValue(request.headers.get("x-forwarded-host"));
  const host = forwardedHost || firstHeaderValue(request.headers.get("host")) || requestUrl.host;
  const hostname = hostName(host);

  if (hostname && !LOCAL_HOSTS.has(hostname)) {
    const forwardedProtocol = firstHeaderValue(request.headers.get("x-forwarded-proto"));
    const protocol = hostname.endsWith(".ngrok-free.dev")
      ? "https:"
      : forwardedProtocol === "http" || forwardedProtocol === "https"
        ? `${forwardedProtocol}:`
        : requestUrl.protocol;
    return new URL(`${protocol}//${host}`).origin;
  }

  return getConfiguredOrigin() ?? requestUrl.origin;
}
