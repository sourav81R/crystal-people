/**
 * Idempotent demo seed: one site manager, 20 fictional warehouse team members,
 * six months of review history and a partly completed current cycle.
 *
 * Run locally only: needs SUPABASE_SERVICE_ROLE_KEY, which must never be deployed.
 * All people and events are fictional.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const managerPassword = process.env.DEMO_MANAGER_PASSWORD;
const employeePassword = process.env.DEMO_EMPLOYEE_PASSWORD;

if (!url || !serviceKey || !managerPassword || !employeePassword) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEMO_MANAGER_PASSWORD and DEMO_EMPLOYEE_PASSWORD in .env.local.",
  );
}
if (managerPassword.length < 12 || employeePassword.length < 12) {
  throw new Error("Demo passwords must contain at least 12 characters.");
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

type Pattern = "rising" | "steady-high" | "declining" | "attendance-dip" | "steady-mid" | "new-joiner";
type Person = { name: string; title: string; department: string; site: string; pattern: Pattern };

const KOLKATA = "Dhulagarh, Kolkata";
const BHUBANESWAR = "Khurda, Bhubaneswar";

const team: Person[] = [
  { name: "Arjun Das", title: "Shift Supervisor", department: "Warehouse Operations", site: KOLKATA, pattern: "steady-high" },
  { name: "Priya Mondal", title: "Inventory Controller", department: "Inventory Control", site: KOLKATA, pattern: "rising" },
  { name: "Rahul Ghosh", title: "Forklift Operator", department: "Warehouse Operations", site: KOLKATA, pattern: "attendance-dip" },
  { name: "Sneha Paul", title: "QA & Food Safety Officer", department: "Quality & Food Safety", site: KOLKATA, pattern: "steady-high" },
  { name: "Imran Sheikh", title: "Dispatch Executive", department: "Dispatch & Loading", site: KOLKATA, pattern: "declining" },
  { name: "Ananya Roy", title: "WMS Data Executive", department: "Inventory Control", site: KOLKATA, pattern: "steady-mid" },
  { name: "Subhajit Pal", title: "Refrigeration Technician", department: "Refrigeration & Maintenance", site: KOLKATA, pattern: "rising" },
  { name: "Mousumi Saha", title: "Warehouse Associate", department: "Warehouse Operations", site: KOLKATA, pattern: "new-joiner" },
  { name: "Deepak Yadav", title: "Loading Supervisor", department: "Dispatch & Loading", site: KOLKATA, pattern: "steady-mid" },
  { name: "Ritu Sharma", title: "Inventory Controller", department: "Inventory Control", site: KOLKATA, pattern: "steady-high" },
  { name: "Sourav Mitra", title: "Forklift Operator", department: "Warehouse Operations", site: KOLKATA, pattern: "declining" },
  { name: "Puja Biswas", title: "Warehouse Associate", department: "Warehouse Operations", site: KOLKATA, pattern: "rising" },
  { name: "Bikash Nayak", title: "Shift Supervisor", department: "Warehouse Operations", site: BHUBANESWAR, pattern: "steady-high" },
  { name: "Swati Mohanty", title: "QA & Food Safety Officer", department: "Quality & Food Safety", site: BHUBANESWAR, pattern: "rising" },
  { name: "Rakesh Behera", title: "Dispatch Executive", department: "Dispatch & Loading", site: BHUBANESWAR, pattern: "attendance-dip" },
  { name: "Lipsa Pradhan", title: "WMS Data Executive", department: "Inventory Control", site: BHUBANESWAR, pattern: "steady-mid" },
  { name: "Manoj Sahoo", title: "Refrigeration Technician", department: "Refrigeration & Maintenance", site: BHUBANESWAR, pattern: "steady-high" },
  { name: "Tanmay Jena", title: "Forklift Operator", department: "Warehouse Operations", site: BHUBANESWAR, pattern: "new-joiner" },
  { name: "Kavita Das", title: "Warehouse Associate", department: "Warehouse Operations", site: BHUBANESWAR, pattern: "declining" },
  { name: "Ajay Patnaik", title: "Loading Supervisor", department: "Dispatch & Loading", site: BHUBANESWAR, pattern: "steady-mid" },
];

const HISTORY_MONTHS = 6;
/** Indexes of people whose current-month review is already done, so the demo cycle is partly complete. */
const CURRENT_DONE = new Set([0, 3, 9, 12, 16, 1, 6]);

const clamp = (value: number) => Math.max(1, Math.min(5, Math.round(value)));

/** Scores for one month. `step` runs 0 (oldest) → HISTORY_MONTHS (current). */
function scoresFor(pattern: Pattern, step: number, jitter: number) {
  const t = step / HISTORY_MONTHS;
  const wobble = ((jitter + step) % 3) - 1; // -1, 0, 1: deterministic variety
  switch (pattern) {
    case "rising":
      return { q: clamp(2.4 + 2.2 * t + wobble * 0.3), a: clamp(3 + 1.6 * t), t: clamp(2.8 + 1.8 * t + wobble * 0.4) };
    case "steady-high":
      return { q: clamp(4.5 + wobble * 0.5), a: clamp(4.7), t: clamp(4.3 + wobble * 0.6) };
    case "declining":
      return { q: clamp(4.3 - 2 * t + wobble * 0.3), a: clamp(4.2 - 1.4 * t), t: clamp(4 - 1.6 * t + wobble * 0.3) };
    case "attendance-dip":
      return { q: clamp(4 + wobble * 0.4), a: clamp(step >= HISTORY_MONTHS - 2 ? 2 : 4), t: clamp(3.8 + wobble * 0.4) };
    case "steady-mid":
      return { q: clamp(3.2 + wobble * 0.6), a: clamp(3.5 + wobble * 0.5), t: clamp(3 + wobble * 0.5) };
    case "new-joiner":
      return { q: clamp(2.5 + 2 * t), a: clamp(4.4), t: clamp(3.2 + 1.2 * t) };
  }
}

const QUALITY: Record<number, string> = {
  1: "Picking and putaway accuracy needs urgent attention: several mis-slotted pallets had to be corrected this month.",
  2: "Scan accuracy slipped this month, with a few pick errors caught at dispatch checks.",
  3: "Output was dependable, with occasional rework on WMS scans and location labels.",
  4: "Work quality was strong: clean scans, correct locations and careful handling of temperature-sensitive stock.",
  5: "Outstanding accuracy: zero recorded pick errors and FEFO rotation followed every time.",
};
const ATTENDANCE: Record<number, string> = {
  1: "Attendance was a serious concern, with repeated unplanned absences affecting shift coverage.",
  2: "Several late arrivals and unplanned leaves put pressure on shift handovers.",
  3: "Attendance was mostly reliable, with a couple of late starts.",
  4: "Reliable on every shift, with only planned leave.",
  5: "Perfect attendance and always ready before the shift briefing.",
};
const TEAMWORK: Record<number, string> = {
  1: "Coordination with the dock and inventory teams broke down at times.",
  2: "Handovers between shifts were sometimes incomplete; clearer communication is needed.",
  3: "Worked well with the team when asked; more proactive updates during peak hours would help.",
  4: "A steady team player who keeps the dock informed and supports colleagues during peaks.",
  5: "Went beyond the role: trained new joiners on cold-room safety and covered critical gaps.",
};
const NEXT_STEP = [
  "Next month: double-check location labels before confirming every putaway.",
  "Next month: arrive 10 minutes early for the shift briefing and log any delay in advance.",
  "Next month: complete a full shift handover note before signing off.",
  "Next month: pair with a senior associate for two shifts to refresh scanner workflows.",
  "Next month: keep the same standard and share your checklist with the new joiners.",
];

function commentFor(scores: { q: number; a: number; t: number }, seed: number) {
  const lowest = Math.min(scores.q, scores.a, scores.t);
  const step =
    lowest >= 4 ? NEXT_STEP[4] : scores.a === lowest ? NEXT_STEP[1] : scores.q === lowest ? NEXT_STEP[seed % 2 === 0 ? 0 : 3] : NEXT_STEP[2];
  return `${QUALITY[scores.q]} ${ATTENDANCE[scores.a]} ${TEAMWORK[scores.t]} ${step}`;
}

async function findOrCreate(email: string, password: string) {
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  const existing = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
  if (existing) return existing.id;
  const created = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  console.log(`Created fictional demo login: ${email}`);
  return created.data.user.id;
}

async function main() {
  const managerEmail = "manager@crystal.example";
  const managerId = await findOrCreate(managerEmail, managerPassword!);
  const { error: managerError } = await supabase.from("profiles").upsert({
    id: managerId,
    full_name: "Ritwik Banerjee",
    role: "manager",
    department: "Site Operations",
    job_title: "Site Operations Manager",
    site: KOLKATA,
  });
  if (managerError) throw managerError;

  const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);

  const reviews: Array<Record<string, string | number>> = [];
  for (let index = 0; index < team.length; index++) {
    const person = team[index];
    const email = `employee${String(index + 1).padStart(2, "0")}@crystal.example`;
    const employeeId = await findOrCreate(email, employeePassword!);
    const { error: profileError } = await supabase.from("profiles").upsert({
      id: employeeId,
      full_name: person.name,
      role: "employee",
      department: person.department,
      job_title: person.title,
      site: person.site,
    });
    if (profileError) throw profileError;
    const { error: teamError } = await supabase
      .from("team_members")
      .upsert({ manager_id: managerId, employee_id: employeeId }, { onConflict: "manager_id,employee_id" });
    if (teamError) throw teamError;

    const firstStep = person.pattern === "new-joiner" ? 3 : 0; // new joiners have a shorter history
    for (let step = firstStep; step <= HISTORY_MONTHS; step++) {
      const isCurrent = step === HISTORY_MONTHS;
      if (isCurrent && !CURRENT_DONE.has(index)) continue;
      const date = new Date(Date.UTC(year, month - 1 - (HISTORY_MONTHS - step), 1));
      const s = scoresFor(person.pattern, step, index);
      reviews.push({
        employee_id: employeeId,
        manager_id: managerId,
        review_month: date.toISOString().slice(0, 10),
        output_quality: s.q,
        attendance: s.a,
        teamwork: s.t,
        comment: commentFor(s, index + step),
      });
    }
  }

  const { error: reviewError } = await supabase
    .from("performance_reviews")
    .upsert(reviews, { onConflict: "employee_id,review_month", ignoreDuplicates: true });
  if (reviewError) throw reviewError;
  console.log(
    `Demo data ready: ${managerEmail} manages ${team.length} fictional team members across two sites, ${reviews.length} reviews over ${HISTORY_MONTHS + 1} months.`,
  );
}

main().catch((error) => {
  console.error("Demo seed failed:", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
});
