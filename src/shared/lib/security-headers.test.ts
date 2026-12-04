import { describe, expect, it } from "vitest";

import {
  buildContentSecurityPolicy,
  buildContentSecurityPolicyHeader,
  buildSecurityHeaders,
  createNonce,
} from "./security-headers";

function scriptSrc(policy: string) {
  return policy.split("; ").find((part) => part.startsWith("script-src "));
}

describe("security headers", () => {
  it("enforces CSP in production with the same-origin API", () => {
    const csp = buildContentSecurityPolicyHeader({
      apiBaseUrl: "https://startup.f-spark.vn",
      appEnv: "production",
      nonce: "abc123",
    });

    expect(csp.key).toBe("Content-Security-Policy");
    expect(csp.value).toContain("frame-ancestors 'none'");
    expect(csp.value).toContain("connect-src 'self' https://startup.f-spark.vn");
    expect(csp.value).toContain("wss://startup.f-spark.vn");
    expect(csp.value).toContain("upgrade-insecure-requests");
  });

  it("lets only nonce-carrying scripts run, never inline scripts or eval", () => {
    const policy = buildContentSecurityPolicy({ appEnv: "production", nonce: "abc123" });

    expect(scriptSrc(policy)).toBe(
      "script-src 'self' 'nonce-abc123' 'strict-dynamic' https://accounts.google.com",
    );
    expect(scriptSrc(policy)).not.toContain("'unsafe-inline'");
    expect(scriptSrc(policy)).not.toContain("'unsafe-eval'");
  });

  it("allows eval only in local development, for React's debugging aids", () => {
    expect(scriptSrc(buildContentSecurityPolicy({ appEnv: "development", nonce: "n" }))).toContain(
      "'unsafe-eval'",
    );
    expect(scriptSrc(buildContentSecurityPolicy({ appEnv: "staging", nonce: "n" }))).not.toContain(
      "'unsafe-eval'",
    );
  });

  it("uses report-only CSP on staging and permits only configured API/WS origins", () => {
    const csp = buildContentSecurityPolicyHeader({
      apiBaseUrl: "https://api-fspark.kusl.io.vn",
      appEnv: "staging",
      nonce: "abc123",
      websocketUrl: "wss://api-fspark.kusl.io.vn/ws",
    });

    expect(csp.key).toBe("Content-Security-Policy-Report-Only");
    expect(csp.value).toContain("https://api-fspark.kusl.io.vn");
    expect(csp.value).toContain("wss://api-fspark.kusl.io.vn");
    expect(csp.value).not.toContain("'unsafe-eval'");
  });

  it("ignores invalid external origins", () => {
    const policy = buildContentSecurityPolicy({
      apiBaseUrl: "javascript:alert(1)",
      appEnv: "production",
      nonce: "abc123",
    });

    expect(policy).not.toContain("javascript:");
  });

  it("creates a different nonce for every request", () => {
    const nonces = new Set(Array.from({ length: 20 }, () => createNonce()));
    expect(nonces.size).toBe(20);
    for (const nonce of nonces) expect(nonce).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });

  it("keeps the static headers but leaves the CSP to the proxy", () => {
    const headers = buildSecurityHeaders({ appEnv: "production" });

    expect(headers).toContainEqual({ key: "X-Frame-Options", value: "DENY" });
    expect(headers).toContainEqual({
      key: "Strict-Transport-Security",
      value: "max-age=31536000",
    });
    expect(headers.some((header) => header.key.startsWith("Content-Security-Policy"))).toBe(false);
  });
});
