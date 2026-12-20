"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Check, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const MIN_LENGTH = 10;

function PasswordField({ id, label, value, onChange, invalid, describedBy }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="password-wrap">
        <input
          id={id}
          className="input"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
          title={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </span>
    </div>
  );
}

export function SetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const longEnough = password.length >= MIN_LENGTH;
  const matches = confirm.length > 0 && password === confirm;
  const mismatch = confirm.length > 0 && !password.startsWith(confirm);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!longEnough) return setError(`Use at least ${MIN_LENGTH} characters.`);
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    const { createClient } = await import("@/lib/supabase/client");
    const { error: updateError } = await createClient().auth.updateUser({ password });
    if (updateError) {
      setBusy(false);
      return setError(/weak|pwned|leaked/i.test(updateError.message) ? "That password is too easy to guess. Try a longer one." : "Could not save your password. Please try again.");
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate className="auth-form">
      <PasswordField id="new-password" label="New password" value={password} onChange={setPassword} describedBy="pw-rules" />
      <PasswordField id="confirm-password" label="Confirm password" value={confirm} onChange={setConfirm} invalid={mismatch} describedBy="pw-rules" />
      <ul className="pw-rules" id="pw-rules" aria-live="polite">
        <li className={longEnough ? "is-met" : undefined}>
          <span className="pw-rule-dot">{longEnough && <Check size={12} strokeWidth={3} aria-hidden="true" />}</span>
          At least {MIN_LENGTH} characters
        </li>
        <li className={matches ? "is-met" : mismatch ? "is-off" : undefined}>
          <span className="pw-rule-dot">{matches && <Check size={12} strokeWidth={3} aria-hidden="true" />}</span>
          {mismatch ? "Passwords don't match yet" : "Both passwords match"}
        </li>
      </ul>
      <p className="auth-tip">Tip: a short sentence is long and easy to remember.</p>
      {error && <p className="alert alert-error" role="alert" style={{ margin: 0 }}><AlertTriangle size={16} aria-hidden="true" />{error}</p>}
      <Button type="submit" size="lg" block disabled={busy}>
        {busy ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> Saving…</> : <>Save and open my dashboard <ArrowRight size={17} aria-hidden="true" /></>}
      </Button>
    </form>
  );
}
