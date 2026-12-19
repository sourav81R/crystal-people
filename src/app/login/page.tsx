import { redirect } from "next/navigation";
import { Languages, ShieldCheck, Sparkles, Users } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { BrandMark } from "@/components/brand/logo";
import { Copyright } from "@/components/shell/copyright";
import { LoginPanel } from "./login-panel";
import { CheckinPhoto } from "./checkin-photo";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getProfile()) redirect("/");
  const { error } = await searchParams;
  const demoEnabled = process.env.DEMO_MODE === "true";

  return (
    <main className="login">
      <section className="login-story">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <BrandMark />
          <span className="brand-name">
            <strong>Crystal People</strong>
            <small>For Crystal Group&apos;s cold-chain teams</small>
          </span>
        </div>

        <div className="story-main">
          <div className="story-copy">
            <h1>
              Better check-ins.<br />
              <span>Stronger teams.</span>
            </h1>
            <p className="lede">
              Monthly performance reviews for warehouse teams. Managers score and coach in minutes, and every team member sees their progress.
            </p>
            <p className="story-pill"><Users size={18} aria-hidden="true" /> 2 sites · 20 people</p>
          </div>

          <CheckinPhoto />

          <ul className="feature-row">
            <li className="feature">
              <span className="feature-icon"><Sparkles size={20} aria-hidden="true" /></span>
              <div><strong>Review Copilot</strong><span>Turn rough shift notes into clear, specific feedback.</span></div>
            </li>
            <li className="feature">
              <span className="feature-icon"><Languages size={20} aria-hidden="true" /></span>
              <div><strong>Multilingual feedback</strong><span>Read feedback in English, हिंदी or বাংলা.</span></div>
            </li>
            <li className="feature">
              <span className="feature-icon"><ShieldCheck size={20} aria-hidden="true" /></span>
              <div><strong>Private by design</strong><span>Postgres row-level security keeps reviews within your team.</span></div>
            </li>
          </ul>
        </div>
      </section>

      <section className="login-panel">
        <LoginPanel demoEnabled={demoEnabled} notice={error === "invite" ? "That set-up link has expired or was already used. Ask your manager to add you again for a fresh link." : undefined} />
        <Copyright className="login-copyright" />
      </section>
    </main>
  );
}
