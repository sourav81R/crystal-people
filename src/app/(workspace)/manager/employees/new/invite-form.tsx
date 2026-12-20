"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Copy, KeyRound, LoaderCircle, MessageCircle, ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { formatMobile, mobileProblem, normalizeMobile } from "@/lib/phone";
import { MobileInput } from "@/components/ui/mobile-input";
import { inviteTeamMember, type InviteState } from "./actions";

type Props = {
  enabled: boolean;
  managerName: string;
  defaultSite: string;
  sites: string[];
  departments: string[];
  jobTitles: string[];
};

/** WhatsApp wants the international number as digits only; "" when none was typed or it isn't valid. */
function whatsappNumber(raw: string) {
  const result = normalizeMobile(raw);
  return result.ok && result.value ? result.value.slice(1) : "";
}

export function InviteForm(props: Props) {
  const [round, setRound] = useState(0);
  return <InviteRound key={round} {...props} onAnother={() => setRound((r) => r + 1)} />;
}

function InviteRound({ enabled, managerName, defaultSite, sites, departments, jobTitles, onAnother }: Props & { onAnother: () => void }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteTeamMember, { status: "idle" });
  const [mobile, setMobile] = useState("");
  const [mobileTouched, setMobileTouched] = useState(false);
  const mobileError = mobileTouched ? mobileProblem(mobile) : "";
  const [copied, setCopied] = useState(false);


  if (state.status === "ok") {
    const first = state.name.split(" ")[0];
    const message = `Hi ${first}, ${managerName} has added you to Crystal People, where you'll see your monthly check-ins and feedback. Open this link to set your password (works once, valid for 1 hour):\n${state.link}`;
    const number = whatsappNumber(mobile);
    const whatsapp = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    return (
      <div className="invite-layout">
        <section className="card card-pad invite-success" aria-live="polite">
          <div className="invite-success-head">
            <Avatar name={state.name} size="lg" />
            <div>
              <span className="chip tone-excellent"><Check size={13} aria-hidden="true" /> {state.reissued ? "New link created" : "Added to your team"}</span>
              <h2>{state.name}</h2>
              <p className="muted" style={{ margin: 0 }}>{state.email}{whatsappNumber(mobile) && <> · {formatMobile(`+${whatsappNumber(mobile)}`)}</>}</p>
            </div>
          </div>

          <div className="field">
            One-time set-up link
            <div className="link-box">
              <input className="input" readOnly value={state.link} aria-label="Set-up link" onFocus={(e) => e.currentTarget.select()} />
              <Button type="button" variant="secondary" onClick={async () => { await navigator.clipboard.writeText(state.link); setCopied(true); }}>
                {copied ? <><Check size={16} aria-hidden="true" /> Copied</> : <><Copy size={16} aria-hidden="true" /> Copy</>}
              </Button>
            </div>
            <span className="field-hint">Works once and expires in 1 hour. If it expires, add {first} again with the same email to get a fresh link.</span>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a className="btn btn-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={17} aria-hidden="true" /> {number ? `Send to ${first} on WhatsApp` : "Share on WhatsApp"}
            </a>
            <Button type="button" variant="secondary" onClick={onAnother}><UserPlus size={16} aria-hidden="true" /> Add another person</Button>
            <Link className="btn btn-ghost" href="/manager/employees">Back to team</Link>
          </div>
        </section>
        <NextSteps first={first} />
      </div>
    );
  }

  return (
    <div className="invite-layout">
      <form
        // Submitting through onSubmit (not the action prop) stops React clearing the form,
        // so after an error (bad number, quota, email in use) nothing has to be typed again.
        onSubmit={(e) => {
          e.preventDefault();
          if (mobileProblem(mobile)) {
            setMobileTouched(true);
            e.currentTarget.querySelector<HTMLInputElement>('input[name="mobile"]')?.focus();
            return;
          }
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
        className="card card-pad form-stack" style={{ gap: 16 }}>
        {!enabled && (
          <p className="alert alert-warn" style={{ margin: 0 }}><AlertTriangle size={16} aria-hidden="true" />Invites need the server key (SUPABASE_SERVICE_ROLE_KEY) configured on this deployment.</p>
        )}
        <div className="field-row">
          <label className="field">
            Full name
            <input className="input" name="full_name" required minLength={2} maxLength={120} autoComplete="off" placeholder="e.g. Amit Kumar" />
          </label>
          <label className="field">
            Email
            <input className="input" name="email" type="email" required maxLength={254} autoComplete="off" placeholder="amit.kumar@example.com" />
            <span className="field-hint">Their sign-in name. No email is sent.</span>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            Job title
            <input className="input" name="job_title" required maxLength={80} list="job-titles" placeholder="e.g. Forklift Operator" />
            <datalist id="job-titles">{jobTitles.map((t) => <option key={t} value={t} />)}</datalist>
          </label>
          <label className="field">
            Department
            <select className="select" name="department" required defaultValue="" style={{ width: "100%", height: 44 }}>
              <option value="" disabled>Choose a department…</option>
              {departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            Site
            <select className="select" name="site" required defaultValue={defaultSite} style={{ width: "100%", height: 44 }}>
              {!defaultSite && <option value="" disabled>Choose a site…</option>}
              {sites.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Mobile <span className="field-optional">(optional)</span></span>
            <MobileInput
              name="mobile"
              value={mobile}
              onValueChange={(digits) => { setMobile(digits); setMobileTouched(false); }}
              onBlur={() => setMobileTouched(true)}
              placeholder="10-digit mobile"
              autoComplete="off"
              invalid={!!mobileError}
              aria-describedby="invite-mobile-hint"
            />
            {mobileError
              ? <span className="field-hint field-error" id="invite-mobile-hint" role="alert">{mobileError} Or leave it empty.</span>
              : <span className="field-hint" id="invite-mobile-hint">Saved to their profile for you to reach them, and fills in WhatsApp. They can change it.</span>}
          </label>
        </div>

        <p className="alert alert-info" style={{ margin: 0 }}>
          <ShieldCheck size={16} aria-hidden="true" />
          <span>They join as an <strong>employee on your team</strong>. They&apos;ll see only their own reviews.</span>
        </p>
        {state.status === "error" && <p className="alert alert-error" role="alert" style={{ margin: 0 }}><AlertTriangle size={16} aria-hidden="true" />{state.message}</p>}
        <div className="form-footer">
          <span className="muted" style={{ fontSize: 13 }}>Up to 10 people per hour.</span>
          <Button type="submit" size="lg" disabled={pending || !enabled}>
            {pending ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> Creating…</> : <><UserPlus size={17} aria-hidden="true" /> Add and create link</>}
          </Button>
        </div>
      </form>
      <NextSteps first="they" />
    </div>
  );
}

function NextSteps({ first }: { first: string }) {
  const who = first === "they" ? "They" : first;
  const s = first === "they" ? "" : "s";
  return (
    <aside className="card card-pad invite-steps">
      <h2><KeyRound size={17} aria-hidden="true" /> What happens next</h2>
      <ol>
        <li><strong>You share the link</strong><span>On WhatsApp, or copy it anywhere. Link previews won&apos;t use it up.</span></li>
        <li><strong>{who} tap{s} &quot;Set up my account&quot;</strong><span>The link works once and expires after an hour.</span></li>
        <li><strong>{who} choose{s} a password</strong><span>From then on, sign in with email and password.</span></li>
        <li><strong>{who} appear{s} in your team</strong><span>Ready for this month&apos;s check-in.</span></li>
      </ol>
    </aside>
  );
}
