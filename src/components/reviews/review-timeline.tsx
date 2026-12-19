import Link from "next/link";
import { MessageSquareQuote, PencilLine } from "lucide-react";
import type { Review } from "@/types/domain";
import { DIMENSION_COLOR, DIMENSIONS, overallOf } from "@/lib/scores";
import { monthLabel, shortMonthLabel, shortMonthYear } from "@/lib/dates";
import { BandChip, Delta, ScoreDots, ScorePill } from "@/components/ui/score";
import { FeedbackExplainer } from "@/components/employee/feedback-explainer";

type Props = {
  /** Newest first. */
  reviews: Review[];
  /** Show the AI "explain" bar under each review (employee view). */
  explain?: boolean;
  /** Build an edit link for each review (manager view). */
  editHref?: (review: Review) => string;
  feedbackLabel?: string;
  /** Render reviews[start, start+limit); deltas still compare against the full list. */
  start?: number;
  limit?: number;
};

export function ReviewTimeline({ reviews, explain = false, editHref, feedbackLabel = "Manager feedback", start = 0, limit }: Props) {
  const shown = reviews.slice(start, limit === undefined ? undefined : start + limit);
  return (
    <ol className="timeline" style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {shown.map((review, i) => {
        const index = start + i;
        const previous = reviews[index + 1];
        const overall = overallOf(review);
        const change = previous ? overall - overallOf(previous) : null;
        return (
          <li key={review.id} id={`m-${review.review_month.slice(0, 7)}`} className={index === 0 ? "tl-item latest" : "tl-item"}>
            <div className="tl-date">
              <strong>{shortMonthLabel(review.review_month)}</strong>
              <small>{index === 0 ? "Latest" : `Rev. ${review.revision}`}</small>
            </div>
            <div className="tl-rail"><span className="tl-node" /></div>
            <article className="card tl-card" aria-label={`Review for ${monthLabel(review.review_month)}`}>
              <div className="tl-inner">
              <div className="tl-card-top">
                <span className="tl-mobile-date">{shortMonthYear(review.review_month)}</span>
                <span style={{ display: "inline-flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  <ScorePill score={overall} />
                  <BandChip score={overall} />
                </span>
                {change !== null && <Delta value={change} suffix="vs previous" />}
              </div>
              <div className="tl-body">
                <ul className="tl-scores" aria-label="Scores">
                  {DIMENSIONS.map(({ key, label }) => (
                    <li key={key} style={{ "--dot": DIMENSION_COLOR[key] } as React.CSSProperties}>
                      <span>{label}</span>
                      <ScoreDots value={review[key]} />
                      <strong>{review[key]}<small>/5</small></strong>
                    </li>
                  ))}
                </ul>
                <blockquote className="quote">
                  <div className="quote-label"><MessageSquareQuote size={14} aria-hidden="true" /> {feedbackLabel}</div>
                  <p>{review.comment}</p>
                </blockquote>
              </div>
              {explain && <FeedbackExplainer reviewId={review.id} />}
              {editHref && (
                <div className="tl-actions">
                  <Link className="btn btn-secondary btn-sm" href={editHref(review)}>
                    <PencilLine size={15} aria-hidden="true" /> Edit review
                  </Link>
                  <span className="muted" style={{ fontSize: 13 }}>
                    Last updated {new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(review.updated_at))}
                  </span>
                </div>
              )}
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
