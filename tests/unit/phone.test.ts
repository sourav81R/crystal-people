import { describe, expect, it } from "vitest";
import { formatMobile, mobileFieldValue, mobileMatches, mobileProblem, normalizeMobile, sanitizeMobileInput } from "@/lib/phone";

describe("normalizeMobile (10-digit Indian mobiles only)", () => {
  it.each([
    ["9876543210", "+919876543210"],
    ["98765 43210", "+919876543210"],
    ["098765-43210", "+919876543210"],
    ["+91 98765 43210", "+919876543210"],
    ["91 9876543210", "+919876543210"],
    ["(+91) 98765.43210", "+919876543210"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeMobile(input)).toEqual({ ok: true, value: expected });
  });

  it("treats empty input as no number", () => {
    expect(normalizeMobile("  ")).toEqual({ ok: true, value: null });
    expect(normalizeMobile(null)).toEqual({ ok: true, value: null });
  });

  it.each([
    "12345", "5876543210", "+91 5876543210", "98765432101", "123456789522222", "call me", "98765abc10", "+44 7700 900123",
  ])("rejects %s", (input) => {
    expect(normalizeMobile(input).ok).toBe(false);
  });
});

describe("sanitizeMobileInput (what the field keeps)", () => {
  it("keeps digits only", () => {
    expect(sanitizeMobileInput("jknkjnk,nk,kjnkj")).toBe("");
    expect(sanitizeMobileInput("98765abc43210")).toBe("9876543210");
    expect(sanitizeMobileInput("98765 43210")).toBe("9876543210");
  });
  it("never goes past 10 digits", () => {
    expect(sanitizeMobileInput("123456789522222")).toBe("1234567895");
    expect(sanitizeMobileInput("98765432109")).toBe("9876543210");
  });
  it("drops a pasted +91 or 0 prefix", () => {
    expect(sanitizeMobileInput("+91 98765 43210")).toBe("9876543210");
    expect(sanitizeMobileInput("098765 43210")).toBe("9876543210");
    expect(sanitizeMobileInput("Call me: +91 98765-43210 (after 6pm)")).toBe("9876543210");
  });
  it("shows a stored number as its 10 digits", () => {
    expect(mobileFieldValue("+919876543210")).toBe("9876543210");
    expect(mobileFieldValue(null)).toBe("");
  });
});

describe("mobileProblem", () => {
  it("explains what is missing", () => {
    expect(mobileProblem("")).toBe("");
    expect(mobileProblem("98765")).toMatch(/5 so far/);
    expect(mobileProblem("1234567890")).toMatch(/starts with 6, 7, 8 or 9/);
    expect(mobileProblem("9876543210")).toBe("");
  });
});

describe("formatMobile and mobileMatches", () => {
  it("groups Indian numbers as 5 + 5", () => {
    expect(formatMobile("+919876543210")).toBe("+91 98765 43210");
  });

  it("finds a number by any 3+ digits, with or without a leading 0 or +91", () => {
    expect(mobileMatches("+919876543210", "98765")).toBe(true);
    expect(mobileMatches("+919876543210", "43210")).toBe(true);
    expect(mobileMatches("+919876543210", "098765")).toBe(true);
    expect(mobileMatches("+919876543210", "+91 98765")).toBe(true);
    expect(mobileMatches("+919876543210", "98")).toBe(false);
    expect(mobileMatches("+919876543210", "Amit")).toBe(false);
    expect(mobileMatches(null, "98765")).toBe(false);
  });
});
