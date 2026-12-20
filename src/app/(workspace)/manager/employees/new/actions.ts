"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { inviteSchema } from "@/lib/validation";
import { normalizeMobile } from "@/lib/phone";

export type InviteState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "ok"; name: string; email: string; link: string; reissued: boolean };

const fail = (message: string): InviteState => ({ status: "error", message });

/** The origin this request arrived on, so links work on localhost, previews and production alike. */
async function requestOrigin() {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  if (!host) return process.env.NEXT_PUBLIC_APP_URL ?? "";
  const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Adds an employee to the signed-in manager's team and returns a one-time
 * set-up link to share (e.g. on WhatsApp). No email is sent.
 */
export async function inviteTeamMember(_state: InviteState, formData: FormData): Promise<InviteState> {
  const manager = await getProfile();
  if (!manager || manager.role !== "manager") return fail("Only managers can add team members.");
  if (!adminConfigured()) return fail("Invites are not configured on this deployment (server key missing).");

  const parsed = inviteSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    job_title: formData.get("job_title"),
    department: formData.get("department"),
    site: formData.get("site"),
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return fail(field === "email" ? "Enter a valid email address." : field === "full_name" ? "Enter the person's full name." : "Fill in job title, department and site.");
  }
  const input = parsed.data;
  const mobile = normalizeMobile(formData.get("mobile"));
  if (!mobile.ok) return fail("Enter a 10-digit mobile number starting with 6, 7, 8 or 9, or leave it empty.");

  // Rate limit runs as the manager (RLS-scoped RPC) before any privileged work.
  const supabase = await createClient();
  const { data: allowed } = await supabase.rpc("consume_invite_quota");
  if (!allowed) return fail("You've added 10 people in the last hour. Please try again later.");

  const admin = createAdminClient();
  const origin = await requestOrigin();
  const linkFor = (tokenHash: string, type: "invite" | "magiclink") =>
    `${origin}/auth/confirm?token_hash=${encodeURIComponent(tokenHash)}&type=${type}`;

  // 1. Create the login and a one-time invite token, without sending an email.
  //    For an email that was invited before but never accepted, Supabase returns
  //    the SAME user with a fresh token, so "no error" does not mean "new person".
  const created = await admin.auth.admin.generateLink({ type: "invite", email: input.email, options: { data: { full_name: input.full_name } } });
  const { data: knownProfile } = created.data?.user
    ? await admin.from("profiles").select("id").eq("id", created.data.user.id).maybeSingle()
    : { data: null };

  if (!created.error && created.data.user && !knownProfile) {
    const userId = created.data.user.id;
    // 2. Profile (role is fixed to employee) and 3. team link. Undo the login if either fails.
    const { error: profileError } = await admin.from("profiles").insert({
      id: userId,
      full_name: input.full_name,
      role: "employee",
      job_title: input.job_title,
      department: input.department,
      site: input.site,
      mobile: mobile.value,
    });
    const { error: teamError } = profileError
      ? { error: profileError }
      : await admin.from("team_members").insert({ manager_id: manager.id, employee_id: userId });
    if (profileError || teamError) {
      await admin.auth.admin.deleteUser(userId);
      return fail("Could not add this person. Nothing was saved; please try again.");
    }
    revalidatePath("/manager", "layout");
    return { status: "ok", name: input.full_name, email: input.email, link: linkFor(created.data.properties.hashed_token, "invite"), reissued: false };
  }

  // The email already has a login. Re-issue a link only if it's someone on this
  // manager's team who has never signed in (an invite that expired or got lost).
  let existing = !created.error && created.data.user ? created.data.user : undefined;
  if (!existing) {
    const alreadyExists = created.error?.code === "email_exists" || /already (been )?registered/i.test(created.error?.message ?? "");
    if (!alreadyExists) return fail("Could not create the invite. Please try again.");
    const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    existing = list?.users.find((u) => u.email?.toLowerCase() === input.email);
  }
  if (!existing) return fail("Could not create the invite. Please try again.");
  const { data: membership } = await admin
    .from("team_members").select("employee_id, removed_at").eq("manager_id", manager.id).eq("employee_id", existing.id).maybeSingle();
  if (membership?.removed_at) {
    return fail("This person was removed from your team. Open Team, choose the Removed tab and press Restore to bring them back.");
  }
  if (!membership || existing.last_sign_in_at) {
    return fail("This email already has a Crystal People account. Ask an admin if they need to move teams.");
  }

  // Reuse the fresh invite token Supabase just issued; otherwise ask for a sign-in link.
  let link: string;
  if (!created.error && created.data.properties?.hashed_token) {
    link = linkFor(created.data.properties.hashed_token, "invite");
  } else {
    const again = await admin.auth.admin.generateLink({ type: "magiclink", email: input.email });
    if (again.error) return fail("Could not create a new link. Please try again.");
    link = linkFor(again.data.properties.hashed_token, "magiclink");
  }
  const { data: person } = await admin.from("profiles").select("full_name, mobile").eq("id", existing.id).single();
  // They never signed in, so the manager's number is the only one: keep it current.
  if (mobile.value && person && person.mobile !== mobile.value) {
    await admin.from("profiles").update({ mobile: mobile.value }).eq("id", existing.id);
  }
  return { status: "ok", name: person?.full_name ?? input.full_name, email: input.email, link, reissued: true };
}
