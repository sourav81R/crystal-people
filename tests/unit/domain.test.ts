import { describe, expect, it } from "vitest";
import { averageScore, formatDelta, scoreBand } from "@/lib/scores";
import { monthToDate, shiftMonth } from "@/lib/dates";
import { aiFeedbackSchema, aiResponseSchema, explainRequestSchema, explainResponseSchema, reviewSchema } from "@/lib/validation";
import { monthlyTrend, signalsFor } from "@/lib/insights";
import type { Review } from "@/types/domain";

const EMPLOYEE = "00000000-0000-4000-8000-000000000001";

function review(month: string, q: number, a: number, t: number): Review {
  return {
    id: `r-${month}`, employee_id: EMPLOYEE, manager_id: "m", review_month: `${month}-01`,
    output_quality: q, attendance: a, teamwork: t, overall_score: averageScore(q, a, t),
    comment: "x", revision: 1, created_at: "", updated_at: "",
  };
}

describe("scores", () => {
  it("calculates the equal-weight score to two decimals", () => {
    expect(averageScore(1, 1, 1)).toBe(1);
    expect(averageScore(5, 5, 5)).toBe(5);
    expect(averageScore(4, 5, 4)).toBe(4.33);
  });
  it("labels score bands so meaning never depends on colour alone", () => {
    expect(scoreBand(4.67).label).toBe("Outstanding");
    expect(scoreBand(3).label).toBe("On track");
    expect(scoreBand(1.67).tone).toBe("concern");
  });
  it("formats deltas with a sign", () => {
    expect(formatDelta(0.333)).toBe("+0.33");
    expect(formatDelta(-1)).toBe("−1.00");
    expect(formatDelta(0)).toBe("±0.00");
  });
});

describe("dates", () => {
  it("converts a month without timezone math", () => expect(monthToDate("2026-12")).toBe("2026-12-01"));
  it("shifts months across year boundaries", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });
});

describe("validation", () => {
  const base = { employee_id: EMPLOYEE, review_month: "2026-12", output_quality: 4, attendance: 5, teamwork: 4, comment: "  Clear feedback  " };
  it("accepts integer ratings and a trimmed required comment", () => {
    expect(reviewSchema.safeParse(base).success).toBe(true);
    expect(reviewSchema.safeParse({ ...base, attendance: 6 }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...base, teamwork: 2.5 }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...base, comment: "  " }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...base, review_month: "2026-13" }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...base, review_month: "0000-01" }).success).toBe(false);
  });
  it("rejects spoofed ownership fields", () => {
    expect(reviewSchema.safeParse({ ...base, manager_id: "spoof" }).success).toBe(false);
  });
  it("bounds copilot notes and defaults them to empty", () => {
    const { comment: _comment, ...scores } = base;
    void _comment;
    expect(aiFeedbackSchema.parse(scores).notes).toBe("");
    expect(aiFeedbackSchema.safeParse({ ...scores, notes: "x".repeat(1001) }).success).toBe(false);
  });
  it("rejects unbounded or extra AI response fields", () => {
    const output = { draft_comment: "Clear next step", strengths: ["Reliable"], improvement_areas: [], action_plan: ["Weekly check-in"], consistency_flags: [] };
    expect(aiResponseSchema.safeParse(output).success).toBe(true);
    expect(aiResponseSchema.safeParse({ ...output, secret: "unexpected" }).success).toBe(false);
    expect(aiResponseSchema.safeParse({ ...output, draft_comment: "x".repeat(2001) }).success).toBe(false);
    expect(aiResponseSchema.safeParse({ ...output, consistency_flags: [{ dimension: "salary", message: "x" }] }).success).toBe(false);
  });
  it("only allows supported explanation languages and requires a focus point", () => {
    expect(explainRequestSchema.safeParse({ review_id: EMPLOYEE, language: "bn" }).success).toBe(true);
    expect(explainRequestSchema.safeParse({ review_id: EMPLOYEE, language: "fr" }).success).toBe(false);
    expect(explainResponseSchema.safeParse({ summary: "ok", doing_well: [], focus_next_month: [] }).success).toBe(false);
  });
});

describe("team pulse signals", () => {
  it("flags repeated low attendance as the most urgent signal", () => {
    const signals = signalsFor(EMPLOYEE, [review("2026-12", 4, 2, 4), review("2026-11", 4, 2, 4)]);
    expect(signals[0]).toMatchObject({ kind: "attendance", title: "Attendance low two months running" });
  });
  it("flags a meaningful drop but not small noise", () => {
    expect(signalsFor(EMPLOYEE, [review("2026-12", 3, 3, 3), review("2026-11", 4, 4, 4)]).map((s) => s.kind)).toContain("drop");
    expect(signalsFor(EMPLOYEE, [review("2026-12", 4, 4, 3), review("2026-11", 4, 4, 4)])).toHaveLength(0);
  });
  it("recognises consistent high performers", () => {
    expect(signalsFor(EMPLOYEE, [review("2026-12", 5, 5, 4), review("2026-11", 5, 4, 5)]).map((s) => s.kind)).toEqual(["recognise"]);
  });
  it("returns nothing without history", () => expect(signalsFor(EMPLOYEE, [])).toEqual([]));
});

describe("monthly trend", () => {
  it("averages per month, oldest first", () => {
    const trend = monthlyTrend([review("2026-12", 5, 5, 5), review("2026-12", 3, 3, 3), review("2026-11", 2, 2, 2)]);
    expect(trend.map((p) => p.month)).toEqual(["2026-11-01", "2026-12-01"]);
    expect(trend[1]).toMatchObject({ output_quality: 4, overall: 4, count: 2 });
  });
});

describe("team member invite", () => {
  const base = { full_name: "Amit Kumar", email: "  Amit.Kumar@Example.com ", job_title: "Forklift Operator", department: "Warehouse Operations", site: "Dhulagarh, Kolkata" };
  it("normalises the email and accepts a complete invite", async () => {
    const { inviteSchema } = await import("@/lib/validation");
    expect(inviteSchema.parse(base).email).toBe("amit.kumar@example.com");
  });
  it("rejects a self-chosen role, bad email or missing fields", async () => {
    const { inviteSchema } = await import("@/lib/validation");
    expect(inviteSchema.safeParse({ ...base, role: "manager" }).success).toBe(false);
    expect(inviteSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
    expect(inviteSchema.safeParse({ ...base, site: " " }).success).toBe(false);
  });
});
