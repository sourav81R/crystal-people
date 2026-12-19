import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/domain";

export async function getProfile(): Promise<Profile | null> {
  // Without Supabase configured there can be no session; render the login page instead of crashing.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("id, full_name, role, department, job_title, site, avatar_path").eq("id", user.id).single();
  return data as Profile | null;
}

export async function requireProfile(role?: Profile["role"]) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (role && profile.role !== role) redirect(profile.role === "manager" ? "/manager" : "/employee");
  return profile;
}
