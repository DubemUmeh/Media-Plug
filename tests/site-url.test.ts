import { describe, it, expect } from "vitest";
import { joinUrlPaths, siteBaseUrl, withSiteBase } from "@/lib/site-url";

describe("SITE_URL helpers", () => {
  it("accepts an absolute http(s) URL and normalizes trailing slashes", () => {
    expect(siteBaseUrl("https://mediaplugs.example")).toBe("https://mediaplugs.example");
    expect(siteBaseUrl("https://mediaplugs.example/")).toBe("https://mediaplugs.example");
    expect(siteBaseUrl("https://mediaplugs.example/app///")).toBe("https://mediaplugs.example/app");
    expect(siteBaseUrl(" http://localhost:3000 ")).toBe("http://localhost:3000");
  });

  it("fails loudly when SITE_URL is missing", () => {
    expect(() => siteBaseUrl(undefined)).toThrow(/SITE_URL is not configured/);
    expect(() => siteBaseUrl("")).toThrow(/SITE_URL is not configured/);
    expect(() => siteBaseUrl("   ")).toThrow(/SITE_URL is not configured/);
  });

  it("rejects invalid or non-http values instead of falling back", () => {
    expect(() => siteBaseUrl("not-a-url")).toThrow(/not a valid absolute URL/);
    expect(() => siteBaseUrl("mediaplugs.example")).toThrow(/not a valid absolute URL/);
    expect(() => siteBaseUrl("ftp://mediaplugs.example")).toThrow(/must use http or https/);
  });

  it("rebases auth links on SITE_URL, preserving path and query", () => {
    const link = "http://localhost:3000/api/auth/reset-password/abc123?callbackURL=%2Fforgot-password";
    expect(withSiteBase(link, "https://mediaplugs.example")).toBe(
      "https://mediaplugs.example/api/auth/reset-password/abc123?callbackURL=%2Fforgot-password",
    );
    const verify = "http://localhost:3000/api/auth/verify-email?token=t.1&callbackURL=%2Fverify-email%3Fflow%3Dverify";
    expect(withSiteBase(verify, "https://mediaplugs.example/")).toBe(
      "https://mediaplugs.example/api/auth/verify-email?token=t.1&callbackURL=%2Fverify-email%3Fflow%3Dverify",
    );
  });

  it("does not duplicate route segments or slashes", () => {
    expect(withSiteBase("https://old.example/api/auth/verify-email?token=x", "https://new.example")).toBe(
      "https://new.example/api/auth/verify-email?token=x",
    );
    expect(withSiteBase("/api/auth/verify-email?token=x", "https://new.example/")).toBe(
      "https://new.example/api/auth/verify-email?token=x",
    );
    expect(withSiteBase("https://old.example/api/auth/verify-email", "https://new.example/app")).toBe(
      "https://new.example/app/api/auth/verify-email",
    );
    // Already-prefixed path is not prefixed twice.
    expect(withSiteBase("https://old.example/app/api/auth/verify-email", "https://new.example/app")).toBe(
      "https://new.example/app/api/auth/verify-email",
    );
  });

  it("joins base and target paths safely", () => {
    expect(joinUrlPaths("", "/api/auth")).toBe("/api/auth");
    expect(joinUrlPaths("/", "/api/auth")).toBe("/api/auth");
    expect(joinUrlPaths("/app", "/api/auth")).toBe("/app/api/auth");
    expect(joinUrlPaths("/app/", "api/auth")).toBe("/app/api/auth");
    expect(joinUrlPaths("/app", "/app/api/auth")).toBe("/app/api/auth");
  });

  it("never echoes the token-bearing link in errors", () => {
    let message = "";
    try {
      withSiteBase("http://[broken", "https://mediaplugs.example");
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).toMatch(/malformed/);
    expect(message).not.toContain("broken");
  });
});
