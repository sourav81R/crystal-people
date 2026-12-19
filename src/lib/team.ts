import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Review, TeamMember } from "@/types/domain";

/**
 * Everything the manager pages need, in two queries. RLS scopes both to the
 * signed-in manager's own team, so no extra filtering is needed for safety.
 */
export async function loadTeam() {
  const supabase = await createClient();
  const [{ data: rows }, { data: reviewRows }] = await Promise.all([
    supabase
      .from("team_members")
      .select("employee_id, profiles!team_members_employee_id_fkey(id, full_name, department, job_title, site)")
      .order("created_at"),
    supabase.from("performance_reviews").select("*").order("review_month", { ascending: false }),
  ]);
  const members = (rows ?? [])
    .map((row) => row.profiles as unknown as TeamMember | null)
    .filter((member): member is TeamMember => !!member)
    .sort((a, b) => a.full_name.localeCompare(b.full_name));
  return { members, reviews: (reviewRows ?? []) as Review[] };
}
