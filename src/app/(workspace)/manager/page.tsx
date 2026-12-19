import Link from "next/link";
import { AlertTriangle, ArrowRight, Award, CalendarDays, CircleCheck, ClipboardPen, Gauge, Info, ListChecks, TrendingDown, TrendingUp, UserPlus, Users } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { loadTeam } from "@/lib/team";
import { currentMonth, isMonth, monthLabel, shiftMonth } from "@/lib/dates";
import { overallOf } from "@/lib/scores";
import { groupByEmployee, monthlyTrend, signalsFor, type SignalKind } from "@/lib/insights";
import { TrendChart } from "@/components/charts/trend-chart";
import { MonthPicker } from "@/components/manager/month-picker";
import { Roster, type RosterEntry } from "@/components/manager/roster";
import { Avatar } from "@/components/ui/avatar";
import { Delta } from "@/components/ui/score";

const SIGNAL_ICON: Record<SignalKind, typeof AlertTriangle> = {
  attendance: AlertTriangle,
  drop: TrendingDown,
  improving: TrendingUp,
  recognise: Award,
};

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function ManagerDashboard({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  // Role check and data load run together; RLS already limits the data to this manager's team.
  const [profile, params, { members, reviews, removedMembers, protectedIds }] = await Promise.all([requireProfile("manager"), searchParams, loadTeam()]);
  const latestMonth = currentMonth();
  const month = isMonth(params.month) && params.month <= latestMonth ? params.month : latestMonth;
  const monthDate = `${month}-01`;
  const prevDate = `${shiftMonth(month, -1)}-01`;

  const byEmployee = groupByEmployee(reviews);
  const cycleReviews = reviews.filter((r) => r.review_month === monthDate);
  const prevReviews = reviews.filter((r) => r.review_month === prevDate);
  const reviewedIds = new Map(cycleReviews.map((r) => [r.employee_id, overallOf(r)]));

  const done = cycleReviews.length;
  const total = members.length;
  const pct = total ? done / total : 0;
  const avg = (rows: typeof reviews) => (rows.length ? rows.reduce((s, r) => s + overallOf(r), 0) / rows.length : null);
  const cycleAvg = avg(cycleReviews);
  const prevAvg = avg(prevReviews);
  const firstPending = members.find((m) => !reviewedIds.has(m.id));

  // Signals use only reviews up to the selected cycle, so past cycles read as they were.
  const names = new Map(members.map((m) => [m.id, m]));
  const signals = members
    .flatMap((m) => signalsFor(m.id, (byEmployee.get(m.id) ?? []).filter((r) => r.review_month <= monthDate)))
    .sort((a, b) => b.priority - a.priority);
  const attentionCount = new Set(signals.filter((s) => s.kind === "attendance" || s.kind === "drop").map((s) => s.employeeId)).size;

  // An unfinished cycle would skew the team average towards whoever was reviewed first, so it joins the trend only once complete.
  const cycleComplete = total > 0 && done === total;
  const trend = monthlyTrend(reviews.filter((r) => (cycleComplete ? r.review_month <= monthDate : r.review_month < monthDate)));
  const entries: RosterEntry[] = members.map((member) => {
    const history = byEmployee.get(member.id) ?? [];
    const last = history[0];
    return {
      member,
      cycleScore: reviewedIds.get(member.id) ?? null,
      lastScore: last ? overallOf(last) : null,
      lastDelta: last && history[1] ? overallOf(last) - overallOf(history[1]) : null,
    };
  });

  const percent = Math.round(pct * 100);
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
  const pendingHref = firstPending ? `/manager/reviews/new?employee_id=${firstPending.id}&month=${month}` : "#checkins";
  const sites = new Set(members.map((m) => m.site).filter(Boolean)).size || 1;
  const departments = new Set(members.map((m) => m.department)).size;

  const stats = [
    { label: "Team members", value: <>{total}</>, foot: `${sites} sites · ${departments} departments`, href: "/manager/employees", Icon: Users, tone: "blue" },
    { label: "Reviews done", value: <>{done}<small> / {total}</small></>, foot: `${monthLabel(monthDate)} cycle`, href: "#checkins", Icon: CircleCheck, tone: "green" },
    { label: "Waiting for review", value: <>{total - done}</>, foot: firstPending ? `Next: ${firstPending.full_name}` : "Everyone is reviewed", href: pendingHref, Icon: ClipboardPen, tone: "sky" },
    {
      label: "Team average",
      value: <>{cycleAvg !== null ? cycleAvg.toFixed(2) : "—"}<small> / 5</small></>,
      foot: cycleAvg !== null && prevAvg !== null && cycleComplete ? <Delta value={cycleAvg - prevAvg} suffix="vs last month" /> : done ? `Across ${done} reviews so far` : "No reviews yet",
      href: "/manager/reviews", Icon: Gauge, tone: "indigo",
    },
    { label: "Needs attention", value: <>{attentionCount}</>, foot: "Score drops or low attendance", href: "#pulse", Icon: AlertTriangle, tone: "amber" },
  ] as const;

  return (
    <>
      <section className="hero dash-hero">
        <div className="dash-hero-top">
          <div>
            <p className="eyebrow dash-date"><CalendarDays size={15} aria-hidden="true" /> {today}</p>
            <h1>{greeting()}, {profile.full_name.split(" ")[0]}!</h1>
            <p className="dash-sub">
              {total === 0
                ? "Your team will appear here once the demo data is seeded."
                : done === total
                  ? `Every check-in for ${monthLabel(monthDate)} is complete. Nice work.`
                  : `Here is your team today: ${total - done} ${total - done === 1 ? "person is" : "people are"} waiting for this month's feedback.`}
            </p>
          </div>
          <div className="dash-actions">
            {firstPending && (
              <Link className="btn btn-primary" href={pendingHref}>
                <ClipboardPen size={17} aria-hidden="true" /> Continue reviews
              </Link>
            )}
            <Link className="btn btn-secondary" href="/manager/employees/new" aria-label="Add team member">
              <UserPlus size={17} aria-hidden="true" /> <span className="lbl-long">Add team member</span><span className="lbl-short">Add member</span>
            </Link>
            <Link className="btn btn-secondary" href="/manager/reviews">
              <ListChecks size={17} aria-hidden="true" /> All reviews
            </Link>
          </div>
        </div>
        <div className="dash-hero-bottom">
          <div className="cycle-progress">
            <div className="cycle-progress-label">
              <strong>{monthLabel(monthDate)} progress</strong>
              <span className="num">{done} of {total} done · {percent}%</span>
            </div>
            <div className="bar-track" role="progressbar" aria-label="Reviews completed this cycle" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
              <div className="bar-fill" style={{ width: `${percent}%`, background: "var(--blue-600)" }} />
            </div>
          </div>
          <MonthPicker month={month} />
        </div>
      </section>

      <section className="stat-grid" aria-label="Cycle summary">
        {stats.map(({ label, value, foot, href, Icon, tone }) => (
          <Link key={label} href={href} className={`card stat-card tone-${tone}`}>
            <span className="stat-icon"><Icon size={22} aria-hidden="true" /></span>
            <span className="stat-copy">
              <span className="stat-label">{label}</span>
              <span className="stat-value">{value}</span>
              <span className="stat-foot">{foot}</span>
            </span>
            <ArrowRight className="stat-arrow" size={18} aria-hidden="true" />
          </Link>
        ))}
      </section>

      <div className="grid-2 section">
        <section className="card">
          <div className="card-head">
            <div>
              <h3>Team trend</h3>
              <p>{cycleComplete ? "Average score per area, last six review months" : `Completed cycles only. ${monthLabel(monthDate).split(" ")[0]} joins when all reviews are in.`}</p>
            </div>
          </div>
          <TrendChart data={trend} caption="Team average score per area by month, on a 1 to 5 scale" />
        </section>

        <section className="card" id="pulse">
          <div className="card-head">
            <div>
              <h3>Team pulse</h3>
              <p>Who to talk to first this cycle</p>
            </div>
          </div>
          {signals.length === 0 ? (
            <div className="empty" style={{ padding: "36px 20px" }}>
              <h3>All steady</h3>
              <p>No drops, attendance risks or standout streaks to flag.</p>
            </div>
          ) : (
            <ul className="signals" style={{ listStyle: "none", margin: 0 }}>
              {signals.slice(0, 4).map((signal) => {
                const person = names.get(signal.employeeId)!;
                const Icon = SIGNAL_ICON[signal.kind];
                return (
                  <li key={`${signal.employeeId}-${signal.kind}`}>
                    <Link className="signal" href={`/manager/employees/${signal.employeeId}`}>
                      <span className={`signal-icon ${signal.kind}`}><Icon size={17} aria-hidden="true" /></span>
                      <span className="signal-copy">
                        <strong>{signal.title}</strong>
                        <span><em>{person.full_name}</em> · {signal.detail}</span>
                      </span>
                      <Avatar name={person.full_name} size="sm" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {signals.length > 4 && <p className="muted" style={{ margin: "0 22px 12px", fontSize: 13 }}>+{signals.length - 4} more signals on individual team pages.</p>}
          <p className="rule-note">
            <Info size={14} aria-hidden="true" style={{ flex: "0 0 auto", marginTop: 2 }} />
            Rule-based, not AI: exact, explainable signals from the scores themselves.
          </p>
        </section>
      </div>

      <div className="section" id="checkins">
        <div className="section-head">
          <div>
            <h2>{monthLabel(monthDate)} check-ins</h2>
            <p>Search, filter by site or department, and open any review.</p>
          </div>
          <Link className="link" href="/manager/reviews">All reviews <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <Roster entries={entries} month={month} removed={removedMembers} protectedIds={protectedIds} />
      </div>
    </>
  );
}
