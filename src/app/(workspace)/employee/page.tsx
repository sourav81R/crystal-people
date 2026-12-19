import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, Snowflake } from "lucide-react";
import { getClaims, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { currentMonth, monthLabel } from "@/lib/dates";
import { overallOf } from "@/lib/scores";
import { monthlyTrend } from "@/lib/insights";
import type { Review } from "@/types/domain";
import { BandChip, Delta } from "@/components/ui/score";
import { DimensionBars } from "@/components/charts/dimension-bars";
import { TrendChart } from "@/components/charts/trend-chart";
import { FeedbackExplainer } from "@/components/employee/feedback-explainer";
import { ReviewTimeline } from "@/components/reviews/review-timeline";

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
  return (
    <>
      <section className="hero">
        <div className="emp-hero-grid">
          <div>
            <p className="eyebrow">Your latest check-in · {monthLabel(latest.review_month)}</p>
            <h1>Hi {firstName}, here is how your month went.</h1>
            <div className="hero-quote">
              <p>{latest.comment}</p>
              <span>Feedback from your manager</span>
            </div>
            <div className="hero-actions">
              <Link className="btn btn-light" href="/employee/performance">See your full timeline <ArrowRight size={16} aria-hidden="true" /></Link>
              {!thisMonthDone && (
                <span className="chip"><Clock3 size={13} aria-hidden="true" /> {monthLabel(`${currentMonth()}-01`)} review coming soon</span>
              )}
            </div>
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

      <section className="section card card-pad" style={{ paddingTop: 18 }}>
        <p className="muted" style={{ margin: "0 0 2px", fontSize: 14 }}>
          Prefer Hindi or Bengali? Get a short, simple explanation of this feedback and what to focus on next month.
        </p>
        <FeedbackExplainer reviewId={latest.id} defaultOpen />
      </section>

      <div className="grid-2 section">
        <section className="card">
          <div className="card-head"><div><h3>Your progress</h3><p>Each area, month by month</p></div></div>
          <TrendChart data={monthlyTrend(reviews)} caption="Your scores per area by month, on a 1 to 5 scale" />
        </section>
        <section className="card card-pad" style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <span className="kpi-icon" style={{ width: 40, height: 40 }}><Snowflake size={19} aria-hidden="true" /></span>
          <h3 style={{ margin: 0, fontSize: 17 }}>How scoring works</h3>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8, fontSize: 14 }}>
            <li><strong style={{ color: "var(--text)" }}>Output quality:</strong> accuracy in picking, putaway and scans; careful handling of cold stock.</li>
            <li><strong style={{ color: "var(--text)" }}>Attendance:</strong> on time for every shift, leave planned in advance.</li>
            <li><strong style={{ color: "var(--text)" }}>Teamwork:</strong> clean shift handovers, helping at the dock during peaks.</li>
          </ul>
          <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>1 = needs urgent support · 3 = meets expectations · 5 = outstanding. Only you and your manager can see your reviews.</p>
        </section>
      </div>

      {reviews.length > 1 && (
        <div className="section">
          <div className="section-head">
            <div><h2>Earlier check-ins</h2><p>Your most recent months</p></div>
            <Link className="link" href="/employee/performance">All {reviews.length} reviews <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          <ReviewTimeline reviews={reviews} start={1} limit={2} />
        </div>
      )}
    </>
  );
}
