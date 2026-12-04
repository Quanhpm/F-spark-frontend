import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  buildContentSecurityPolicyHeader,
  createNonce,
  securityHeaderOptionsFromEnv,
} from "@/shared/lib/security-headers";

const REFRESH_COOKIE_NAMES =
  process.env.NEXT_PUBLIC_APP_ENV === "staging" ||
  process.env.NEXT_PUBLIC_APP_ENV === "production"
    ? ["__Host-fspark-refresh"]
    : ["__Host-fspark-refresh", "fspark-refresh"];

const PROTECTED_PREFIXES = [
  "/admin",
  "/student",
  "/mentor",
  "/instructor",
  "/change-password",
];

const securityHeaderOptions = securityHeaderOptionsFromEnv();

function isProtected(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function redirectToLogin(request: NextRequest) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set(
    "next",
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );
  return NextResponse.redirect(loginUrl);
}

export function proxy(request: NextRequest) {
  if (
    isProtected(request.nextUrl.pathname) &&
    !REFRESH_COOKIE_NAMES.some((name) => request.cookies.has(name))
  ) {
    return redirectToLogin(request);
  }

  // A fresh nonce per request. Next.js reads it from the CSP request header
  // and stamps it on its own scripts while rendering the page.
  const csp = buildContentSecurityPolicyHeader({
    ...securityHeaderOptions,
    nonce: createNonce(),
  });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(csp.key, csp.value);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set(csp.key, csp.value);
  return response;
}

export const config = {
  matcher: [
    // Every page; API calls, build assets and public files need no CSP.
    "/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt|xml|webmanifest)$).*)",
  ],
};
