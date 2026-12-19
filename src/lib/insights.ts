/**
 * Team pulse: rule-based signals computed from scores.
 *
 * These are deliberately NOT produced by AI. Spotting "attendance fell two months
 * in a row" is arithmetic: it should be exact, explainable and free. AI is used
 * only where language matters (writing and explaining feedback).
 */
import type { Review } from "@/types/domain";
import { overallOf } from "@/lib/scores";

export type SignalKind = "drop" | "attendance" | "recognise" | "improving";

export type Signal = {
  employeeId: string;
  kind: SignalKind;
  title: string;
  detail: string;
  /** Higher = more urgent; used for sorting. */
  priority: number;
};

/** `history` must be newest-first for a single employee. */
export function signalsFor(employeeId: string, history: Review[]): Signal[] {
  const [latest, previous, older] = history;
  if (!latest) return [];
  const signals: Signal[] = [];
  const latestOverall = overallOf(latest);

  if (latest.attendance <= 2) {
    const repeated = previous && previous.attendance <= 2;
    signals.push({
      employeeId,
      kind: "attendance",
      title: repeated ? "Attendance low two months running" : "Attendance dropped",
      detail: `Attendance scored ${latest.attendance}/5${previous ? ` (was ${previous.attendance}/5)` : ""}. Worth a private conversation about shift timing or support.`,
      priority: repeated ? 95 : 80,
    });
  }

  if (previous) {
    const change = latestOverall - overallOf(previous);
    if (change <= -0.66) {
      signals.push({
        employeeId,
        kind: "drop",
        title: "Overall score fell",
        detail: `Down ${Math.abs(change).toFixed(2)} points from the previous review.`,
        priority: 70 + Math.round(Math.abs(change) * 10),
      });
    } else if (change >= 0.66 && older && overallOf(previous) >= overallOf(older)) {
      signals.push({
        employeeId,
        kind: "improving",
        title: "Improving steadily",
        detail: `Up ${change.toFixed(2)} points and rising for two reviews. Say so in this month's feedback.`,
        priority: 40,
      });
    }
  }

  if (latestOverall >= 4.33 && previous && overallOf(previous) >= 4.33) {
    signals.push({
      employeeId,
      kind: "recognise",
      title: "Consistent high performer",
      detail: "Scored 4.33+ in each of the last two reviews. A candidate for recognition or for mentoring new joiners.",
      priority: 30,
    });
  }

  return signals;
}

/** Group a flat, newest-first review list by employee. */
export function groupByEmployee(reviews: Review[]) {
  const map = new Map<string, Review[]>();
  for (const review of reviews) {
    const list = map.get(review.employee_id) ?? [];
    list.push(review);
    map.set(review.employee_id, list);
  }
  return map;
}

export type TrendPoint = { month: string; output_quality: number; attendance: number; teamwork: number; overall: number; count: number };

/** Monthly averages across all supplied reviews, oldest → newest. */
export function monthlyTrend(reviews: Review[], limit = 6): TrendPoint[] {
  const buckets = new Map<string, Review[]>();
  for (const review of reviews) {
    const key = review.review_month.slice(0, 10);
    buckets.set(key, [...(buckets.get(key) ?? []), review]);
  }
  const avg = (rows: Review[], pick: (r: Review) => number) =>
    Math.round((rows.reduce((sum, r) => sum + pick(r), 0) / rows.length) * 100) / 100;
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-limit)
    .map(([month, rows]) => ({
      month,
      output_quality: avg(rows, (r) => r.output_quality),
      attendance: avg(rows, (r) => r.attendance),
      teamwork: avg(rows, (r) => r.teamwork),
      overall: avg(rows, (r) => overallOf(r)),
      count: rows.length,
    }));
}
