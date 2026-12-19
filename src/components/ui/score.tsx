import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { formatDelta, formatScore, scoreBand } from "@/lib/scores";
import { cn } from "@/lib/utils";

/** Overall score with its tone; the band label travels in the title for non-colour readers. */
export function ScorePill({ score, className }: { score: number; className?: string }) {
  const band = scoreBand(score);
  return (
    <span className={cn("score-pill", `tone-${band.tone}`, className)} title={band.label}>
      {formatScore(score)}
      <small>/ 5</small>
    </span>
  );
}

export function BandChip({ score }: { score: number }) {
  const band = scoreBand(score);
  return (
    <span className={cn("chip", `tone-${band.tone}`)}>
      <span className="chip-dot" />
      {band.label}
    </span>
  );
}

export function Delta({ value, suffix }: { value: number | null; suffix?: string }) {
  if (value === null) return null;
  const rounded = Math.round(value * 100) / 100;
  const direction = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
  const Icon = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : ArrowRight;
  const word = direction === "up" ? "up" : direction === "down" ? "down" : "no change";
  return (
    <span className={cn("delta", direction)}>
      <Icon size={14} aria-hidden="true" />
      <span className="visually-hidden">{word} </span>
      {formatDelta(rounded)}
      {suffix && <span className="muted" style={{ fontWeight: 500 }}>&nbsp;{suffix}</span>}
    </span>
  );
}

/** Five dots, filled up to the score. Decorative: the number is always shown beside it. */
export function ScoreDots({ value }: { value: number }) {
  return (
    <span className="dots" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={n <= value ? "on" : undefined} />
      ))}
    </span>
  );
}
