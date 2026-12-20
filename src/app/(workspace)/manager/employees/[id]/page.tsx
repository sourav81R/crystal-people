import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, ClipboardPlus, MapPin, Phone } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { currentMonth } from "@/lib/dates";
import { overallOf } from "@/lib/scores";
import { monthlyTrend, signalsFor } from "@/lib/insights";
import type { Review, TeamMember } from "@/types/domain";
import { formatMobile } from "@/lib/phone";
import { Avatar } from "@/components/ui/avatar";
import { BandChip, Delta, ScorePill } from "@/components/ui/score";
import { LazyTrendChart } from "@/components/charts/lazy-trend-chart";
import { DimensionBars } from "@/components/charts/dimension-bars";
import { ReviewTimeline } from "@/components/reviews/review-timeline";
import { RestoreBanner } from "@/components/manager/restore-banner";

export default async function EmployeeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();

  // RLS: a manager can read only profiles and reviews of their own team. The role check runs alongside.
  const [, { data: member }, { data: history }, { data: membership }] = await Promise.all([
    requireProfile("manager"),
    supabase.from("profiles").select("id, full_name, department, job_title, site, role, mobile").eq("id", id).maybeSingle(),
    supabase.from("performance_reviews").select("*").eq("employee_id", id).order("review_month", { ascending: false }),
    supabase.from("team_members").select("removed_at").eq("employee_id", id).maybeSingle(),
  ]);
  if (!member || member.role !== "employee") notFound();
  const person = member as TeamMember;
  const reviews = (history ?? []) as Review[];
  const [latest, previous] = reviews;
  const month = currentMonth();
  const reviewedThisMonth = latest?.review_month === `${month}-01`;
  const signals = signalsFor(id, reviews);
  const removedAt = membership?.removed_at ?? null;
  const removedOn = removedAt
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(removedAt))
    : "";

  return (
    <>
      <Link className="btn btn-primary back-link" href="/manager/employees"><ArrowLeft size={17} aria-hidden="true" /> Back to Team</Link>

      <header className="page-header" style={{ alignItems: "center" }}>
        <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <Avatar name={person.full_name} size="lg" />
          <div>
            <p className="eyebrow" style={{ marginBottom: 4 }}>{person.job_title ?? "Team member"}</p>
            <h1>{person.full_name}</h1>
            <p className="lede" style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 6, fontSize: 14 }}>
              {person.department && <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><Building2 size={15} aria-hidden="true" />{person.department}</span>}
              {person.site && <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><MapPin size={15} aria-hidden="true" />{person.site}</span>}
              {person.mobile && (
                <a className="person-phone" href={`tel:${person.mobile}`} aria-label={`Call ${person.full_name} on ${formatMobile(person.mobile)}`}>
                  <Phone size={15} aria-hidden="true" />{formatMobile(person.mobile)}
                </a>
              )}
            </p>
          </div>
        </div>
        {!removedAt && (
          <div className="header-actions">
            <Link className="btn btn-primary" href={`/manager/reviews/new?employee_id=${id}&month=${month}`}>
              <ClipboardPlus size={17} aria-hidden="true" /> {reviewedThisMonth ? "Edit this month's review" : "Start this month's review"}
            </Link>
          </div>
        )}
      </header>

      {removedAt && <RestoreBanner id={id} name={person.full_name} removedOn={removedOn} />}

      {!removedAt && signals.length > 0 && (
        <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
          {signals.map((s) => (
            <p key={s.kind} className={s.kind === "recognise" || s.kind === "improving" ? "alert alert-success" : "alert alert-warn"} style={{ margin: 0 }}>
              <strong>{s.title}.</strong>&nbsp;{s.detail}
            </p>
          ))}
        </div>
      )}

      {latest ? (
        <div className="grid-2">
          <section className="card">
            <div className="card-head"><div><h2>Score trend</h2><p>Each area across recent reviews</p></div></div>
            <LazyTrendChart data={monthlyTrend(reviews)} caption={`${person.full_name}'s scores per area by month`} />
          </section>
          <section className="card card-pad" style={{ display: "grid", gap: 18, alignContent: "start" }}>
            <div>
              <p className="eyebrow">Latest review</p>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <ScorePill score={overallOf(latest)} />
                <BandChip score={overallOf(latest)} />
                {previous && <Delta value={overallOf(latest) - overallOf(previous)} suffix="vs previous" />}
              </div>
            </div>
            <DimensionBars scores={latest} previous={previous} />
            <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>{reviews.length} reviews on record.</p>
          </section>
        </div>
      ) : null}

      <div className="section">
        <div className="section-head"><div><h2>Review history</h2><p>Exactly what {person.full_name.split(" ")[0]} sees on their timeline.</p></div></div>
        {reviews.length === 0 ? (
          <div className="card empty"><h3>No reviews yet</h3><p>The first monthly check-in will appear here.</p></div>
        ) : (
          <ReviewTimeline reviews={reviews} editHref={removedAt ? undefined : (r) => `/manager/reviews/new?employee_id=${id}&month=${r.review_month.slice(0, 7)}`} />
        )}
      </div>
    </>
  );
}
