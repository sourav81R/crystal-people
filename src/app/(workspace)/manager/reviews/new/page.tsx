import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { loadTeam } from "@/lib/team";
import { currentMonth, isMonth, monthLabel } from "@/lib/dates";
import ReviewForm from "@/components/reviews/review-form";

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ employee_id?: string; month?: string }> }) {
  const [, params, { members, reviews }] = await Promise.all([requireProfile("manager"), searchParams, loadTeam()]);
  const month = isMonth(params.month) && params.month <= currentMonth() ? params.month : currentMonth();
  const monthDate = `${month}-01`;

  const employee = members.find((m) => m.id === params.employee_id) ?? null;
  const existing = employee ? reviews.find((r) => r.employee_id === employee.id && r.review_month === monthDate) : undefined;
  const history = employee
    ? reviews.filter((r) => r.employee_id === employee.id && r.review_month < monthDate).slice(0, 6)
    : [];
  const reviewed = new Set(reviews.filter((r) => r.review_month === monthDate).map((r) => r.employee_id));
  const pendingOthers = members.filter((m) => !reviewed.has(m.id) && m.id !== employee?.id);

  return (
    <>
      <Link className="btn btn-primary back-link" href="/manager"><ArrowLeft size={17} aria-hidden="true" /> Back to Overview</Link>
      <header className="page-header">
        <div>
          <p className="eyebrow">{monthLabel(monthDate)} check-in</p>
          <h1>{existing ? "Update review" : employee ? `Review ${employee.full_name.split(" ")[0]}` : "New monthly review"}</h1>
          <p className="lede">Score three areas, jot what you saw, and let the copilot help you write feedback that is fair, specific and useful.</p>
        </div>
      </header>
      <ReviewForm
        key={`${employee?.id ?? "none"}-${month}`}
        employees={members}
        employee={employee}
        month={month}
        review={existing}
        history={history}
        nextPending={pendingOthers[0] ?? null}
        reviewedIds={[...reviewed]}
      />
    </>
  );
}
