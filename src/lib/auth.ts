import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/domain";

const supabaseConfigured = () => !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/**
 * The signed-in user's verified token claims, or null.
 *
 * getClaims() checks the JWT signature against the project's public signing
 * keys (ES256), cached after the first fetch, so it does not call the Auth
 * server on every request the way getUser() does. cache() shares one result
 * between the layout and the page of a single render.
 */
export const getClaims = cache(async () => {
  // Without Supabase configured there can be no session; render the login page instead of crashing.
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const claims = await getClaims();
  if (!claims) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name, role, department, job_title, site, avatar_path, mobile").eq("id", claims.sub).single();
  return data as Profile | null;
});

export async function requireProfile(role?: Profile["role"]) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (role && profile.role !== role) redirect(profile.role === "manager" ? "/manager" : "/employee");
  return profile;
}
