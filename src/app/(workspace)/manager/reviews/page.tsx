import Link from "next/link";
import { ClipboardPlus, SquarePen } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { loadTeam } from "@/lib/team";
import { monthLabel } from "@/lib/dates";
import { overallOf } from "@/lib/scores";
import { Avatar } from "@/components/ui/avatar";
import { ScorePill } from "@/components/ui/score";

export default async function ReviewsPage() {
  const [, { members, reviews }] = await Promise.all([requireProfile("manager"), loadTeam()]);
  const names = new Map(members.map((m) => [m.id, m]));
  const months = [...new Set(reviews.map((r) => r.review_month))];

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Manager workspace</p>
          <h1>Reviews</h1>
          <p className="lede">{reviews.length} check-ins across {months.length} months, newest first.</p>
        </div>
        <div className="header-actions">
          <Link className="btn btn-primary" href="/manager/reviews/new"><ClipboardPlus size={17} aria-hidden="true" /> New review</Link>
        </div>
      </header>

      {months.length === 0 ? (
        <div className="card empty"><h2>No reviews yet</h2><p>Completed check-ins will appear here, grouped by month.</p></div>
      ) : (
        <div style={{ display: "grid", gap: 22 }}>
          {months.map((month) => {
            const rows = reviews.filter((r) => r.review_month === month);
            const avg = rows.reduce((s, r) => s + overallOf(r), 0) / rows.length;
            return (
              <section key={month} className="card" style={{ overflow: "hidden" }}>
                <div className="card-head" style={{ paddingBottom: 14, borderBottom: "1px solid var(--line)" }}>
                  <div>
                    <h2>{monthLabel(month)}</h2>
                    <p>{rows.length} of {members.length} reviewed · average {avg.toFixed(2)}</p>
                  </div>
                </div>
                <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {rows.map((review) => {
                    const person = names.get(review.employee_id);
                    const name = person?.full_name ?? "Team member";
                    return (
                      <li key={review.id} className="roster-row review-row">
                        <Link className="person" href={`/manager/employees/${review.employee_id}`}>
                          <Avatar name={name} size="sm" />
                          <span className="person-copy"><strong>{name}</strong><small>{person?.job_title ?? ""}</small></span>
                        </Link>
                        <span className="cell-muted col-dept" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{review.comment}</span>
                        <ScorePill score={overallOf(review)} />
                        <Link className="edit-icon-btn" href={`/manager/reviews/new?employee_id=${review.employee_id}&month=${month.slice(0, 7)}`} aria-label={`Edit ${name}'s ${monthLabel(month)} review`} title="Edit review">
                          <SquarePen size={17} strokeWidth={2.2} aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
