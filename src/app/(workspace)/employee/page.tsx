import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronRight, Clock3, ShieldCheck } from "lucide-react";
import { getClaims, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { currentMonth, monthLabel, shortMonthYear } from "@/lib/dates";
import { DIMENSION_COLOR, DIMENSIONS, overallOf, scoreBand } from "@/lib/scores";
import { monthlyTrend } from "@/lib/insights";
import type { Review } from "@/types/domain";
import { BandChip, Delta, ScorePill } from "@/components/ui/score";
import { DimensionBars } from "@/components/charts/dimension-bars";
import { LazyTrendChart } from "@/components/charts/lazy-trend-chart";
import { FeedbackExplainer } from "@/components/employee/feedback-explainer";

const SCORING = [
  { key: "output_quality", label: "Output quality", text: "Accurate picking, putaway and scans; careful handling of cold stock." },
  { key: "attendance", label: "Attendance", text: "On time for every shift, with leave planned in advance." },
  { key: "teamwork", label: "Teamwork", text: "Clean shift handovers and helping at the dock during peaks." },
] as const;

export default async function EmployeeHome() {
  const [profile, claims, supabase] = await Promise.all([requireProfile("employee"), getClaims(), createClient()]);
  // RLS limits this to the signed-in employee's own reviews.
  const { data } = await supabase.from("performance_reviews").select("*").eq("employee_id", claims?.sub ?? profile.id).order("review_month", { ascending: false });
  const reviews = (data ?? []) as Review[];
  const [latest, previous] = reviews;
  const firstName = profile.full_name.split(" ")[0];
  const thisMonthDone = latest?.review_month === `${currentMonth()}-01`;

  if (!latest) {
    return (
      <section className="card empty" style={{ padding: "64px 24px" }}>
        <div className="empty-icon"><CalendarDays size={24} aria-hidden="true" /></div>
        <h3>Welcome, {firstName}</h3>
        <p>Your first monthly check-in will appear here as soon as your manager shares it. You will see your scores, their feedback, and a simple explanation in your language.</p>
      </section>
    );
  }

  const overall = overallOf(latest);
  const earlier = reviews.slice(1, 5);
  return (
    <>
      <section className="hero emp-hero">
        <div className="emp-hero-grid">
          <div className="emp-hero-main">
            <div className="emp-hero-eyebrow">
              <p className="eyebrow">Your latest check-in · {monthLabel(latest.review_month)}</p>
              {!thisMonthDone && (
                <span className="chip"><Clock3 size={13} aria-hidden="true" /> {monthLabel(`${currentMonth()}-01`)} review coming soon</span>
              )}
            </div>
            <h1>Hi {firstName}, here is how your month went.</h1>
            <figure className="hero-quote">
              <blockquote><p>{latest.comment}</p></blockquote>
              <figcaption>
                <span>Feedback from your manager</span>
                <Link className="link" href="/employee/performance">Full timeline <ArrowRight size={15} aria-hidden="true" /></Link>
              </figcaption>
            </figure>
            <FeedbackExplainer reviewId={latest.id} defaultOpen hint="A short summary and what to focus on next month" />
          </div>

          <div className="hero-score">
            <div className="hero-score-top">
              <div>
                <p className="eyebrow" style={{ marginBottom: 6 }}>Overall</p>
                <div className="hero-score-value">{overall.toFixed(2)}<small> / 5</small></div>
              </div>
              <BandChip score={overall} />
            </div>
            {previous && <Delta value={overall - overallOf(previous)} suffix={`vs ${monthLabel(previous.review_month).split(" ")[0]}`} />}
            <DimensionBars scores={latest} previous={previous} />
          </div>
        </div>
      </section>

      <div className="emp-grid section">
        <section className="card">
          <div className="card-head"><div><h2>Your progress</h2><p>Each area, month by month</p></div></div>
          <LazyTrendChart data={monthlyTrend(reviews)} height={220} caption="Your scores per area by month, on a 1 to 5 scale" />
        </section>

        <section className="card recent-card" aria-labelledby="earlier-title">
          <div className="card-head">
            <div><h2 id="earlier-title">Earlier check-ins</h2><p>{earlier.length ? "Tap a month to read the full feedback" : "Your earlier months will show here"}</p></div>
            {reviews.length > 1 && <Link className="link" href="/employee/performance">All {reviews.length} <ArrowRight size={15} aria-hidden="true" /></Link>}
          </div>
          {earlier.length > 0 ? (
            <ul className="recent-list">
              {earlier.map((review, i) => {
                const score = overallOf(review);
                const before = reviews[i + 2];
                return (
                  <li key={review.id}>
                    <Link className="recent-row" href={`/employee/performance#m-${review.review_month.slice(0, 7)}`}>
                      <span className="recent-month">
                        <strong>{shortMonthYear(review.review_month)}</strong>
                        <small>
                          {scoreBand(score).label}
                          {before && <> · <Delta value={score - overallOf(before)} /></>}
                        </small>
                      </span>
                      <span className="recent-dims">
                        {DIMENSIONS.map(({ key, label }) => (
                          <span key={key} title={label}>
                            <i style={{ background: DIMENSION_COLOR[key] }} aria-hidden="true" />
                            <span className="visually-hidden">{label} </span>{review[key]}
                          </span>
                        ))}
                      </span>
                      <ScorePill score={score} />
                      <ChevronRight size={16} className="recent-go" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted" style={{ padding: "12px 24px 22px", margin: 0, fontSize: 14 }}>This is your first check-in. Next month you will see how you are moving.</p>
          )}
        </section>
      </div>

      <section className="card scoring-strip section" aria-labelledby="scoring-title">
        <div className="scoring-intro">
          <h2 id="scoring-title">How scoring works</h2>
          <p>1 = needs urgent support · 3 = meets expectations · 5 = outstanding</p>
          <p className="scoring-private"><ShieldCheck size={14} aria-hidden="true" /> Only you and your manager can see your reviews.</p>
        </div>
        <ul className="scoring-list">
          {SCORING.map((item) => (
            <li key={item.key}>
              <i style={{ background: DIMENSION_COLOR[item.key] }} aria-hidden="true" />
              <div><strong>{item.label}</strong><span>{item.text}</span></div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
