"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";

export type TeamChangeResult =
  | { ok: true; changed: string[]; skipped: number }
  | { ok: false; message: string };

const idsSchema = z.array(z.string().uuid()).min(1).max(100);

/** Long enough to mean "until restored". Supabase stores this as a ban end date. */
const BAN_UNTIL_RESTORED = "876000h";

/**
 * Remove people from (or restore them to) the signed-in manager's team.
 * The database function only touches the caller's own team and never the demo
 * sign-in accounts. Removed people are also blocked from signing in.
 */
async function setRemoved(employeeIds: unknown, removed: boolean): Promise<TeamChangeResult> {
  const manager = await getProfile();
  if (!manager || manager.role !== "manager") return { ok: false, message: "Only managers can change the team." };

  const parsed = idsSchema.safeParse(employeeIds);
  if (!parsed.success) return { ok: false, message: "Choose at least one person." };
  const ids = [...new Set(parsed.data)];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_team_members_removed", { p_employee_ids: ids, p_removed: removed });
  if (error) return { ok: false, message: removed ? "Could not remove. Nothing was changed; please try again." : "Could not restore. Please try again." };
  const changed = (data ?? []) as string[];

  // Block (or unblock) sign-in for the people who actually changed.
  if (changed.length && adminConfigured()) {
    const admin = createAdminClient();
    await Promise.all(
      changed.map((id) => admin.auth.admin.updateUserById(id, { ban_duration: removed ? BAN_UNTIL_RESTORED : "none" })),
    );
  }

  revalidatePath("/manager", "layout");
  return { ok: true, changed, skipped: ids.length - changed.length };
}

export async function removeTeamMembers(employeeIds: string[]) {
  return setRemoved(employeeIds, true);
}

export async function restoreTeamMembers(employeeIds: string[]) {
  return setRemoved(employeeIds, false);
}
