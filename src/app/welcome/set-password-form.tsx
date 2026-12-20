"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const MIN_LENGTH = 10;

export function SetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < MIN_LENGTH) return setError(`Use at least ${MIN_LENGTH} characters.`);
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
    <form onSubmit={submit} noValidate style={{ display: "grid", gap: 14 }}>
      <label className="field">
        New password
        <span className="link-box">
          <input className="input" type={show ? "text" : "password"} autoComplete="new-password" required minLength={MIN_LENGTH} value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" className="btn btn-ghost" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
          </button>
        </span>
        <span className="field-hint">At least {MIN_LENGTH} characters. A short sentence is easy to remember.</span>
      </label>
      <label className="field">
        Confirm password
        <input className="input" type={show ? "text" : "password"} autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </label>
      {error && <p className="alert alert-error" role="alert" style={{ margin: 0 }}><AlertTriangle size={16} aria-hidden="true" />{error}</p>}
      <Button type="submit" size="lg" block disabled={busy}>
        {busy ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> Saving…</> : <>Save and open my dashboard <ArrowRight size={17} aria-hidden="true" /></>}
      </Button>
    </form>
  );
}
