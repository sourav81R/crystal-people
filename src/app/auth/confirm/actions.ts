"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const TYPES = ["invite", "magiclink"] as const;

/** Exchanges the one-time token for a session. Runs only on a deliberate button press. */
export async function acceptInvite(formData: FormData) {
  const tokenHash = String(formData.get("token_hash") ?? "");
  const type = String(formData.get("type") ?? "") as (typeof TYPES)[number];
  if (!tokenHash || !TYPES.includes(type)) redirect("/login?error=invite");

  const supabase = await createClient();
  await supabase.auth.signOut(); // never attach the new account to someone else's open session
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) redirect("/login?error=invite");
  redirect("/welcome");
}
