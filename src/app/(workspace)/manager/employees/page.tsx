import Link from "next/link";
import { ClipboardPlus, UserPlus } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { loadTeam } from "@/lib/team";
import { currentMonth } from "@/lib/dates";
import { overallOf } from "@/lib/scores";
import { groupByEmployee } from "@/lib/insights";
import { Roster, type RosterEntry } from "@/components/manager/roster";

export default async function TeamPage() {
  const [, { members, reviews, removedMembers, protectedIds }] = await Promise.all([requireProfile("manager"), loadTeam()]);
  const byEmployee = groupByEmployee(reviews);
  const month = currentMonth();

  const entries: RosterEntry[] = members.map((member) => {
    const history = byEmployee.get(member.id) ?? [];
    const [last, previous] = history;
    return {
      member,
      cycleScore: history.find((r) => r.review_month === `${month}-01`) ? overallOf(history[0]) : null,
      lastScore: last ? overallOf(last) : null,
      lastDelta: last && previous ? overallOf(last) - overallOf(previous) : null,
    };
  });

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Manager workspace</p>
          <h1>Your team</h1>
          <p className="lede">{members.length} people across warehouse operations, inventory, dispatch, quality and maintenance.</p>
        </div>
        <div className="header-actions">
          <Link className="btn btn-secondary" href="/manager/employees/new"><UserPlus size={17} aria-hidden="true" /> Add team member</Link>
          <Link className="btn btn-primary" href="/manager/reviews/new"><ClipboardPlus size={17} aria-hidden="true" /> New review</Link>
        </div>
      </header>
      <Roster entries={entries} month={month} mode="directory" removed={removedMembers} protectedIds={protectedIds} />
    </>
  );
}
