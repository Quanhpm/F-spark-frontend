import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { config, proxy } from "./proxy";

function nonceOf(policy: string | null) {
  return policy?.match(/'nonce-([^']+)'/)?.[1];
}

function cspOf(headers: Headers) {
  return (
    headers.get("content-security-policy") ??
    headers.get("content-security-policy-report-only")
  );
}

describe("route protection proxy", () => {
  it("redirects a protected route to login when the refresh cookie is absent", () => {
    const response = proxy(
      new NextRequest("https://startup.f-spark.vn/admin/users?tab=active"),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://startup.f-spark.vn/login?next=%2Fadmin%2Fusers%3Ftab%3Dactive",
    );
  });

  it.each(["__Host-fspark-refresh", "fspark-refresh"])(
    "allows the request when %s is present",
    (cookieName) => {
      const request = new NextRequest(
        "https://startup.f-spark.vn/student/dashboard",
      );
      request.cookies.set(cookieName, "opaque-refresh-token");

      const response = proxy(request);

      expect(response.status).toBe(200);
      expect(response.headers.get("x-middleware-next")).toBe("1");
    },
  );

  it("lets Google's return to the calendar callback through without the cookie", () => {
    const response = proxy(
      new NextRequest(
        "https://startup.f-spark.vn/mentor/google-calendar/callback?code=abc&state=xyz",
      ),
    );

    expect(response.status).toBe(200);
    expect(
      proxy(new NextRequest("https://startup.f-spark.vn/mentor/google-calendar")).status,
    ).toBe(307);
  });

  it("lets public pages through without a sign-in", () => {
    for (const path of ["/", "/login", "/about", "/privacy", "/administrator-help"]) {
      const response = proxy(new NextRequest(`https://startup.f-spark.vn${path}`));
      expect(response.status).toBe(200);
    }
  });
});

describe("content security policy nonce", () => {
  it("gives every page response a CSP with a fresh nonce and no unsafe-inline script", () => {
    const first = proxy(new NextRequest("https://startup.f-spark.vn/login"));
    const second = proxy(new NextRequest("https://startup.f-spark.vn/login"));
    const policy = cspOf(first.headers);

    expect(policy).toContain("'strict-dynamic'");
    expect(policy?.split("; ").find((part) => part.startsWith("script-src"))).not.toContain(
      "'unsafe-inline'",
    );
    expect(nonceOf(policy)).toBeTruthy();
    expect(nonceOf(policy)).not.toBe(nonceOf(cspOf(second.headers)));
  });

  it("passes the same policy to the renderer so Next.js can stamp the nonce on its scripts", () => {
    const response = proxy(new NextRequest("https://startup.f-spark.vn/login"));
    const policy = cspOf(response.headers);
    const forwarded = response.headers.get("x-middleware-request-content-security-policy")
      ?? response.headers.get("x-middleware-request-content-security-policy-report-only");

    expect(forwarded).toBe(policy);
  });

  it("runs on pages but not on API calls or build assets", () => {
    const matcher = new RegExp(`^${config.matcher[0]}$`);

    expect(matcher.test("/")).toBe(true);
    expect(matcher.test("/login")).toBe(true);
    expect(matcher.test("/student/grades")).toBe(true);
    expect(matcher.test("/api/auth/refresh")).toBe(false);
    expect(matcher.test("/_next/static/chunks/main.js")).toBe(false);
    expect(matcher.test("/apple-touch-icon.png")).toBe(false);
  });
});
