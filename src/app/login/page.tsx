import { redirect } from "next/navigation";
import { Languages, ShieldCheck, Sparkles } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { BrandMark } from "@/components/brand/logo";
import { Copyright } from "@/components/shell/copyright";
import { LoginPanel } from "./login-panel";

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
            <strong style={{ fontSize: 17 }}>Crystal People</strong>
            <small>For Crystal Group&apos;s cold-chain teams</small>
          </span>
        </div>

        <div className="story-main">
          <div style={{ display: "grid", gap: 18 }}>
            <h1>
              Monthly check-ins,<br />
              <span>kept cold-chain precise.</span>
            </h1>
            <p className="lede" style={{ margin: 0 }}>
              Fair, fast performance reviews for warehouse teams. Managers score and coach in minutes; every team member sees their progress in a language they are comfortable with.
            </p>
            <div className="temp-strip" aria-label="Crystal temperature zones">
              <span><b>−18°C</b> Frozen</span>
              <span><b>+4°C</b> Chilled</span>
              <span><b>+25°C</b> Ambient</span>
              <span><b>2</b> sites · <b>20</b> people</span>
            </div>
          </div>

          <ul className="feature-list">
            <li className="feature">
              <span className="feature-icon"><Sparkles size={19} aria-hidden="true" /></span>
              <div><strong>Review Copilot</strong><span>Rough shift notes become clear, specific feedback, and the copilot flags notes that contradict the scores.</span></div>
            </li>
            <li className="feature">
              <span className="feature-icon"><Languages size={19} aria-hidden="true" /></span>
              <div><strong>Feedback in English, हिंदी, বাংলা</strong><span>Floor staff get a plain-language explanation and next-month focus in their own language.</span></div>
            </li>
            <li className="feature">
              <span className="feature-icon"><ShieldCheck size={19} aria-hidden="true" /></span>
              <div><strong>Private by design</strong><span>Postgres row-level security: people see only their own reviews; managers only their team.</span></div>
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
