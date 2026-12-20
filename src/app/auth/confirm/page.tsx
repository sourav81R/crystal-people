import type { Metadata } from "next";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/brand/logo";
import { Copyright } from "@/components/shell/copyright";
import { acceptInvite } from "./actions";

export const metadata: Metadata = { title: "Set up your account", robots: { index: false, follow: false } };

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
        <BrandMark light />
        <div>
          <p className="eyebrow">Crystal People</p>
          <h1 className="h1" style={{ fontSize: 26 }}>{valid ? "Welcome to your team" : "This link isn't complete"}</h1>
          <p className="muted" style={{ margin: "8px 0 0" }}>
            {valid
              ? "Your manager has added you to Crystal People. This is where you'll see your monthly check-ins and feedback, in English, हिंदी or বাংলা."
              : "Please open the full link your manager sent you, or ask them for a new one."}
          </p>
        </div>
        {valid && (
          <form action={acceptInvite} style={{ display: "grid", gap: 12 }}>
            <input type="hidden" name="token_hash" value={token_hash} />
            <input type="hidden" name="type" value={type} />
            <button className="btn btn-primary btn-lg btn-block" type="submit">
              Set up my account <ArrowRight size={17} aria-hidden="true" />
            </button>
            <p className="login-foot" style={{ justifyContent: "center" }}><ShieldCheck size={13} aria-hidden="true" /> Next, you&apos;ll choose your own password.</p>
          </form>
        )}
      </section>
      <Copyright />
    </main>
  );
}
