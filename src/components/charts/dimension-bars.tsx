import { DIMENSION_COLOR, DIMENSIONS } from "@/lib/scores";
import type { ScoreSet } from "@/types/domain";
import { Delta } from "@/components/ui/score";

/** One bar per dimension, 0–5, with the number and the change from last month beside it. */
export function DimensionBars({ scores, previous }: { scores: ScoreSet; previous?: ScoreSet | null }) {
  return (
    <div className="bars">
      {DIMENSIONS.map(({ key, label }) => (
        <div className="bar-row" key={key}>
          <div className="bar-label">
            <span>{label}</span>
            <span style={{ display: "inline-flex", gap: 10, alignItems: "baseline" }}>
              {previous && <Delta value={scores[key] - previous[key]} />}
              <strong>{scores[key]}/5</strong>
            </span>
          </div>
          <div className="bar-track" aria-hidden="true">
            <div className="bar-fill" style={{ width: `${(scores[key] / 5) * 100}%`, background: DIMENSION_COLOR[key] }} />
          </div>
        </div>
      ))}
    </div>
  );
}
