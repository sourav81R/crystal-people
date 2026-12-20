import type { Metadata } from "next";
import { CalendarCheck2, Languages, ShieldCheck, LockKeyhole } from "lucide-react";
import { CrystalMark } from "@/components/brand/logo";
import { Copyright } from "@/components/shell/copyright";
import { acceptInvite } from "./actions";
import { SetupButton } from "./submit-button";

export const metadata: Metadata = { title: "Set up your account", robots: { index: false, follow: false } };

const PERKS = [
  { icon: CalendarCheck2, title: "Monthly check-ins", text: "Scores for output quality, attendance and teamwork." },
  { icon: Languages, title: "Feedback in your language", text: "Read it in English, हिंदी or বাংলা." },
  { icon: LockKeyhole, title: "Private to you", text: "Only you and your manager see your reviews." },
];

/**
 * Landing page for invite links. Opening it does NOT use the token: chat apps
 * (WhatsApp, Slack) fetch links to build previews, which would burn a one-time
 * link. The token is only spent when the person presses the button.
 */
export default async function ConfirmInvitePage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const { token_hash = "", type = "" } = await searchParams;
  const valid = token_hash.length > 0 && (type === "invite" || type === "magiclink");

  return (
    <main className="auth-screen">
      <section className="card auth-card">
        <header className="auth-head">
          <span className="auth-mark"><CrystalMark size={28} /></span>
          <p className="eyebrow">Crystal People</p>
          <h1>{valid ? "Welcome to your team" : "This link isn't complete"}</h1>
          <p className="auth-lede">
            {valid
              ? "Your manager has added you to Crystal People, where you'll see your monthly check-ins and feedback."
              : "Please open the full link your manager sent you, or ask them for a new one."}
          </p>
        </header>
        {valid && (
          <>
            <ul className="auth-perks">
              {PERKS.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className="auth-perk-icon"><Icon size={17} aria-hidden="true" /></span>
                  <span><strong>{title}</strong><small>{text}</small></span>
                </li>
              ))}
            </ul>
            <form action={acceptInvite} className="auth-actions">
              <input type="hidden" name="token_hash" value={token_hash} />
              <input type="hidden" name="type" value={type} />
              <SetupButton />
              <p className="auth-note"><ShieldCheck size={14} aria-hidden="true" /> Next, you&apos;ll choose your own password.</p>
            </form>
          </>
        )}
      </section>
      <Copyright />
    </main>
  );
}
