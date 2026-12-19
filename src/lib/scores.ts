import type { Dimension, ScoreSet } from "@/types/domain";

export const DIMENSIONS: ReadonlyArray<{ key: Dimension; label: string; hint: string }> = [
  { key: "output_quality", label: "Output quality", hint: "Pick/putaway accuracy, scan discipline, careful handling of cold stock" },
  { key: "attendance", label: "Attendance", hint: "On time for every shift, planned leave, ready for the briefing" },
  { key: "teamwork", label: "Teamwork", hint: "Shift handovers, dock coordination, helping colleagues at peak" },
];

/** One colour per area, shared by the trend chart lines, the score bars and the score dots. */
export const DIMENSION_COLOR: Record<Dimension, string> = {
  output_quality: "var(--series-1)",
  attendance: "var(--series-2)",
  teamwork: "var(--series-3)",
};

export const SCALE_LABELS: Record<number, string> = {
  1: "Needs urgent support",
  2: "Below expectations",
  3: "Meets expectations",
  4: "Strong",
  5: "Outstanding",
};

/** Equal-weight average, rounded to two decimals (mirrors the generated DB column). */
export function averageScore(outputQuality: number, attendance: number, teamwork: number) {
  return Math.round(((outputQuality + attendance + teamwork) / 3) * 100) / 100;
}

export function overallOf(scores: ScoreSet) {
  return averageScore(scores.output_quality, scores.attendance, scores.teamwork);
}

export type Tone = "excellent" | "good" | "steady" | "watch" | "concern";

/** A label + tone for an overall score. Tone drives colour, the label keeps meaning readable without colour. */
export function scoreBand(score: number): { label: string; tone: Tone } {
  if (score >= 4.5) return { label: "Outstanding", tone: "excellent" };
  if (score >= 3.75) return { label: "Strong", tone: "good" };
  if (score >= 3) return { label: "On track", tone: "steady" };
  if (score >= 2.25) return { label: "Needs focus", tone: "watch" };
  return { label: "Needs support", tone: "concern" };
}

export function formatScore(score: number | null | undefined) {
  return score === null || score === undefined || Number.isNaN(score) ? "—" : Number(score).toFixed(2);
}

export function formatDelta(delta: number) {
  const rounded = Math.round(delta * 100) / 100;
  if (rounded === 0) return "±0.00";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toFixed(2)}`;
}
