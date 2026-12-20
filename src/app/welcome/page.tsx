import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BriefcaseBusiness, Mail, MapPin } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CrystalMark } from "@/components/brand/logo";
import { Copyright } from "@/components/shell/copyright";
import { SetPasswordForm } from "./set-password-form";

export const metadata: Metadata = { title: "Choose your password", robots: { index: false, follow: false } };

/** "SOURAV" or "sourav" reads as "Sourav"; mixed-case names are left as typed. */
function displayFirstName(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0] ?? "";
  if (first !== first.toUpperCase() && first !== first.toLowerCase()) return first;
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

export default async function WelcomePage() {
  const profile = await getProfile();
  if (!profile) redirect("/login?error=invite");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email;

  return (
    <main className="auth-screen">
      <section className="card auth-card">
        <header className="auth-head">
          <span className="auth-mark"><CrystalMark size={28} /></span>
          <p className="eyebrow">Almost done</p>
          <h1>Hi {displayFirstName(profile.full_name)}, choose a password</h1>
          <p className="auth-lede">You&apos;ll sign in with this email and the password you choose.</p>
          {email && <span className="auth-chip"><Mail size={14} aria-hidden="true" />{email}</span>}
          {(profile.job_title || profile.site) && (
            <p className="auth-meta">
              {profile.job_title && <span><BriefcaseBusiness size={14} aria-hidden="true" />{profile.job_title}</span>}
              {profile.site && <span><MapPin size={14} aria-hidden="true" />{profile.site}</span>}
            </p>
          )}
        </header>
        <SetPasswordForm />
      </section>
      <Copyright />
    </main>
  );
}
