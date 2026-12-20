import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BrandMark } from "@/components/brand/logo";
import { Copyright } from "@/components/shell/copyright";
import { SetPasswordForm } from "./set-password-form";

export const metadata: Metadata = { title: "Choose your password", robots: { index: false, follow: false } };

export default async function WelcomePage() {
  const profile = await getProfile();
  if (!profile) redirect("/login?error=invite");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  return (
    <main className="auth-screen">
      <section className="card auth-card">
        <BrandMark light />
        <div>
          <p className="eyebrow">Almost done</p>
          <h1 className="h1" style={{ fontSize: 26 }}>Hi {profile.full_name.split(" ")[0]}, choose a password</h1>
          <p className="muted" style={{ margin: "8px 0 0" }}>
            You&apos;ll sign in with <strong style={{ color: "var(--text)" }}>{data.user?.email}</strong> and this password.
            {profile.job_title && profile.site ? ` You're set up as ${profile.job_title} at ${profile.site}.` : ""}
          </p>
        </div>
        <SetPasswordForm />
      </section>
      <Copyright />
    </main>
  );
}
