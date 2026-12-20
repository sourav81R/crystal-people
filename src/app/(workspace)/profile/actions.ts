"use server";

import { revalidatePath } from "next/cache";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalizeMobile } from "@/lib/phone";

export type MobileUpdate = { ok: true; mobile: string | null } | { ok: false; message: string };

/** Add, change or remove the signed-in person's own mobile number. RLS limits the update to their own row. */
export async function updateMyMobile(raw: string): Promise<MobileUpdate> {
  const profile = await getProfile();
  if (!profile) return { ok: false, message: "Please sign in again." };

  const parsed = normalizeMobile(raw);
  if (!parsed.ok) return { ok: false, message: "Enter a 10-digit mobile number starting with 6, 7, 8 or 9." };

  const supabase = await createClient();
  // The one-click demo accounts are shared by every visitor: never store a real number on them.
  if (process.env.DEMO_MODE === "true") {
    const { data: demoIds } = await supabase.rpc("demo_account_ids");
    if (((demoIds ?? []) as string[]).includes(profile.id)) {
      return { ok: false, message: "This demo account is shared with every visitor, so numbers aren't saved here. In your own account it saves straight away." };
    }
  }

  const { error } = await supabase.from("profiles").update({ mobile: parsed.value }).eq("id", profile.id);
  if (error) return { ok: false, message: "Could not save. Please try again." };

  revalidatePath("/", "layout");
  return { ok: true, mobile: parsed.value };
}
