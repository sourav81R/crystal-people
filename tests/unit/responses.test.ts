import { afterEach, describe, expect, it } from "vitest";
import { sameOrigin } from "@/lib/responses";

const req = (headers: Record<string, string>) => new Request("http://internal/api", { method: "POST", headers });

describe("sameOrigin (CSRF guard)", () => {
  afterEach(() => { delete process.env.NEXT_PUBLIC_APP_URL; });

  it("accepts the host the app is actually served on, on any port", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    expect(sameOrigin(req({ origin: "http://localhost:3001", host: "localhost:3001" }))).toBe(true);
  });
  it("accepts a proxied deployment host", () => {
    expect(sameOrigin(req({ origin: "https://crystal-people.vercel.app", host: "internal", "x-forwarded-host": "crystal-people.vercel.app" }))).toBe(true);
  });
  it("accepts the configured app URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://people.example.com";
    expect(sameOrigin(req({ origin: "https://people.example.com", host: "internal" }))).toBe(true);
  });
  it("rejects cross-site and missing or invalid origins", () => {
    expect(sameOrigin(req({ origin: "https://evil.example", host: "localhost:3000" }))).toBe(false);
    expect(sameOrigin(req({ host: "localhost:3000" }))).toBe(false);
    expect(sameOrigin(req({ origin: "null", host: "localhost:3000" }))).toBe(false);
  });
});
