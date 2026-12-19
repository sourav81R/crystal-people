import { CalendarDays } from "lucide-react";
import { getClaims, requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { overallOf } from "@/lib/scores";
import type { Review } from "@/types/domain";
import { ReviewTimeline } from "@/components/reviews/review-timeline";

export default async function EmployeeTimeline() {
  const [profile, claims, supabase] = await Promise.all([requireProfile("employee"), getClaims(), createClient()]);
  const { data } = await supabase.from("performance_reviews").select("*").eq("employee_id", claims?.sub ?? profile.id).order("review_month", { ascending: false });
  const reviews = (data ?? []) as Review[];
  const best = reviews.length ? Math.max(...reviews.map(overallOf)) : null;

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">My timeline</p>
          <h1>Every check-in, in one place</h1>
          <p className="lede">Your scores and your manager&apos;s feedback, newest first. Tap a language under any review for a simple explanation.</p>
        </div>
        {reviews.length > 0 && (
          <div className="header-actions">
            <span className="chip"><CalendarDays size={13} aria-hidden="true" /> {reviews.length} reviews</span>
            {best !== null && <span className="chip tone-excellent">Best: {best.toFixed(2)}</span>}
          </div>
        )}
      </header>
      {reviews.length === 0 ? (
        <section className="card empty">
          <div className="empty-icon"><CalendarDays size={22} aria-hidden="true" /></div>
          <h3>Your timeline starts here</h3>
          <p>New check-ins shared by your manager will appear here.</p>
        </section>
      ) : (
        <ReviewTimeline reviews={reviews} explain />
      )}
    </>
  );
}
