import Link from "next/link";
import { AlertTriangle, ArrowRight, Award, CircleCheck, Gauge, Info, TrendingDown, TrendingUp, Users } from "lucide-react";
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
  const profile = await requireProfile("manager");
  const params = await searchParams;
  const latestMonth = currentMonth();
  const month = isMonth(params.month) && params.month <= latestMonth ? params.month : latestMonth;
  const monthDate = `${month}-01`;
  const prevDate = `${shiftMonth(month, -1)}-01`;

  const { members, reviews } = await loadTeam();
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

  const R = 62;
  const C = 2 * Math.PI * R;

  return (
    <>
      <section className="hero">
        <div className="hero-grid">
          <div>
            <p className="eyebrow">{monthLabel(monthDate)} review cycle</p>
            <h1>{greeting()}, {profile.full_name.split(" ")[0]}.</h1>
            <p style={{ margin: "10px 0 0", fontSize: 16, maxWidth: 560 }}>
              {total === 0
                ? "Your team will appear here once the demo data is seeded."
                : done === total
                  ? `Every check-in for ${monthLabel(monthDate)} is complete. Nice work.`
                  : `${done} of ${total} check-ins complete. ${total - done} ${total - done === 1 ? "person is" : "people are"} waiting for feedback.`}
            </p>
            <div className="hero-actions">
              {firstPending && (
                <Link className="btn btn-light btn-lg" href={`/manager/reviews/new?employee_id=${firstPending.id}&month=${month}`}>
                  Continue reviews <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              <MonthPicker month={month} />
            </div>
          </div>
          <div className="progress-ring" role="img" aria-label={`${Math.round(pct * 100)}% of reviews complete`}>
            <svg width="100%" height="100%" viewBox="0 0 148 148">
              <circle cx="74" cy="74" r={R} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="12" />
              <circle cx="74" cy="74" r={R} fill="none" stroke="url(#ringGrad)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${C * pct} ${C}`} />
              <defs>
                <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#38bdf8" />
                  <stop offset="1" stopColor="#818cf8" />
                </linearGradient>
              </defs>
            </svg>
            <div className="progress-ring-center">
              <strong>{Math.round(pct * 100)}%</strong>
              <small>{done}/{total} done</small>
            </div>
          </div>
        </div>
      </section>

      <section className="kpis" aria-label="Cycle summary">
        <article className="card kpi">
          <div className="kpi-top">Team size <span className="kpi-icon"><Users size={17} aria-hidden="true" /></span></div>
          <div className="kpi-value">{total}</div>
          <div className="kpi-foot">{new Set(members.map((m) => m.site).filter(Boolean)).size || 1} sites · {new Set(members.map((m) => m.department)).size} departments</div>
        </article>
        <article className="card kpi">
          <div className="kpi-top">Completed <span className="kpi-icon"><CircleCheck size={17} aria-hidden="true" /></span></div>
          <div className="kpi-value">{done}<small> / {total}</small></div>
          <div className="kpi-foot">{total - done} pending this cycle</div>
        </article>
        <article className="card kpi">
          <div className="kpi-top">Cycle average <span className="kpi-icon"><Gauge size={17} aria-hidden="true" /></span></div>
          <div className="kpi-value">{cycleAvg !== null ? cycleAvg.toFixed(2) : "—"}<small> / 5</small></div>
          <div className="kpi-foot">
            {cycleAvg !== null && prevAvg !== null && cycleComplete ? <Delta value={cycleAvg - prevAvg} suffix="vs last month" /> : done ? `Across ${done} reviews so far` : "No reviews yet"}
          </div>
        </article>
        <article className="card kpi">
          <div className="kpi-top">Needs attention <span className="kpi-icon" style={{ background: "var(--watch-bg)", color: "var(--watch)" }}><AlertTriangle size={17} aria-hidden="true" /></span></div>
          <div className="kpi-value">{attentionCount}</div>
          <div className="kpi-foot">Score drops or low attendance</div>
        </article>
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

        <section className="card">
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

      <div className="section">
        <div className="section-head">
          <div>
            <h2>{monthLabel(monthDate)} check-ins</h2>
            <p>Search, filter by site or department, and open any review.</p>
          </div>
          <Link className="link" href="/manager/reviews">All reviews <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <Roster entries={entries} month={month} />
      </div>
    </>
  );
}
