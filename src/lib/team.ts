import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { RemovedMember, Review, TeamMember } from "@/types/domain";

type MemberRow = { employee_id: string; removed_at: string | null; profiles: unknown };

/**
 * Everything the manager pages need. RLS scopes every query to the signed-in
 * manager's own team, so no extra filtering is needed for safety.
 *
 * `members` and `reviews` cover only people still on the team; people the
 * manager removed are returned separately in `removedMembers` (their history is
 * kept). `protectedIds` are the one-click demo sign-in accounts, which can
 * never be removed.
 */
export async function loadTeam() {
  const supabase = await createClient();
  const PERSON = "profiles!team_members_employee_id_fkey(id, full_name, department, job_title, site, mobile)";
  const [teamResult, { data: reviewRows }, { data: demoIds }] = await Promise.all([
    supabase.from("team_members").select(`employee_id, removed_at, ${PERSON}`).order("created_at"),
    supabase.from("performance_reviews").select("*").order("review_month", { ascending: false }),
    process.env.DEMO_MODE === "true" ? supabase.rpc("demo_account_ids") : Promise.resolve({ data: [] as string[] }),
  ]);

  // Before migration 008 the removed_at column does not exist (42703): read the team the old way.
  let rows = teamResult.data as MemberRow[] | null;
  if (teamResult.error?.code === "42703") {
    const fallback = await supabase.from("team_members").select(`employee_id, ${PERSON}`).order("created_at");
    rows = ((fallback.data ?? []) as Omit<MemberRow, "removed_at">[]).map((row) => ({ ...row, removed_at: null }));
  }

  const byName = (a: TeamMember, b: TeamMember) => a.full_name.localeCompare(b.full_name);
  const members: TeamMember[] = [];
  const removedMembers: RemovedMember[] = [];
  for (const row of rows ?? []) {
    const person = row.profiles as TeamMember | null;
    if (!person) continue;
    if (row.removed_at) removedMembers.push({ ...person, removed_at: row.removed_at });
    else members.push(person);
  }
  members.sort(byName);
  removedMembers.sort(byName);

  const activeIds = new Set(members.map((m) => m.id));
  const reviews = ((reviewRows ?? []) as Review[]).filter((r) => activeIds.has(r.employee_id));
  return { members, reviews, removedMembers, protectedIds: (demoIds ?? []) as string[] };
}
