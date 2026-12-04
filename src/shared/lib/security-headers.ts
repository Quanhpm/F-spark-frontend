export type SecurityHeaderOptions = {
  apiBaseUrl?: string;
  appEnv?: string;
  websocketUrl?: string;
};

type ContentSecurityPolicyOptions = SecurityHeaderOptions & {
  /** Per-request nonce that lets Next.js' own scripts run. */
  nonce: string;
};

type SecurityHeader = {
  key: string;
  value: string;
};

function originOf(value?: string) {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (!["http:", "https:", "ws:", "wss:"].includes(url.protocol)) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

function websocketOrigin(apiBaseUrl?: string, websocketUrl?: string) {
  const explicitOrigin = originOf(websocketUrl);
  if (explicitOrigin) return explicitOrigin;

  const apiOrigin = originOf(apiBaseUrl);
  if (!apiOrigin) return null;
  return apiOrigin.replace(/^http:/, "ws:").replace(/^https:/, "wss:");
}

function directive(name: string, sources: Array<string | null>) {
  return `${name} ${[...new Set(sources.filter(Boolean))].join(" ")}`;
}

/**
 * Reads the options from the environment, so next.config and the proxy
 * build the same policy.
 */
export function securityHeaderOptionsFromEnv(): SecurityHeaderOptions {
  const appEnv = process.env.NEXT_PUBLIC_APP_ENV;
  // On staging and production the browser calls the API through the same-origin /api rewrite.
  const apiBaseUrl =
    appEnv === "staging" || appEnv === "production"
      ? undefined
      : process.env.NEXT_PUBLIC_API_BASE_URL;

  return {
    apiBaseUrl,
    appEnv,
    websocketUrl: process.env.NEXT_PUBLIC_WS_URL,
  };
}

/** A fresh, unguessable nonce for one request. */
export function createNonce() {
  return btoa(crypto.randomUUID());
}

export function buildContentSecurityPolicy({
  apiBaseUrl,
  appEnv,
  nonce,
  websocketUrl,
}: ContentSecurityPolicyOptions) {
  const apiOrigin = originOf(apiBaseUrl);
  const wsOrigin = websocketOrigin(apiBaseUrl, websocketUrl);
  const isProduction = appEnv === "production";
  // Only scripts carrying this request's nonce, and the scripts they load
  // ('strict-dynamic'), may run. No inline script or on* handler is allowed.
  // 'self' and the Google origin are a fallback for browsers without
  // 'strict-dynamic'; browsers that support it ignore them.
  const scriptSources = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    // React uses eval for its development-only debugging aids.
    !isProduction && appEnv !== "staging" ? "'unsafe-eval'" : null,
    "https://accounts.google.com",
  ];

  const directives = [
    directive("default-src", ["'self'"]),
    directive("base-uri", ["'self'"]),
    directive("object-src", ["'none'"]),
    directive("frame-ancestors", ["'none'"]),
    directive("form-action", ["'self'"]),
    directive("script-src", scriptSources),
    directive("style-src", [
      "'self'",
      "'unsafe-inline'",
      "https://accounts.google.com",
      "https://fonts.googleapis.com",
    ]),
    directive("font-src", ["'self'", "data:", "https://fonts.gstatic.com"]),
    directive("img-src", [
      "'self'",
      "data:",
      "blob:",
      "https://accounts.google.com",
      "https://*.googleusercontent.com",
    ]),
    directive("connect-src", [
      "'self'",
      apiOrigin,
      wsOrigin,
      "https://accounts.google.com",
      "https://oauth2.googleapis.com",
    ]),
    directive("frame-src", ["https://accounts.google.com"]),
    directive("worker-src", ["'self'", "blob:"]),
    directive("media-src", ["'self'", "blob:"]),
    directive("manifest-src", ["'self'"]),
  ];

  if (isProduction) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

/**
 * The CSP header for one page response. Enforced in production, report-only
 * elsewhere so staging shows violations without breaking.
 */
export function buildContentSecurityPolicyHeader(
  options: ContentSecurityPolicyOptions,
): SecurityHeader {
  return {
    key:
      options.appEnv === "production"
        ? "Content-Security-Policy"
        : "Content-Security-Policy-Report-Only",
    value: buildContentSecurityPolicy(options),
  };
}

/**
 * Static headers for every response. The CSP is not here: it carries a
 * per-request nonce, so the proxy sets it.
 */
export function buildSecurityHeaders(
  options: Pick<SecurityHeaderOptions, "appEnv">,
): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    {
      key: "Cross-Origin-Opener-Policy",
      value: "same-origin-allow-popups",
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
  ];

  if (options.appEnv === "production" || options.appEnv === "staging") {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000",
    });
  }

  return headers;
}
