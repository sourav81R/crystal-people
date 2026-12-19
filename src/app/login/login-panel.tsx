"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, HardHat, LoaderCircle, Lock, UserCog } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { demoSignIn, type DemoState } from "./actions";

export function LoginPanel({ demoEnabled, notice }: { demoEnabled: boolean; notice?: string }) {
  const router = useRouter();
  const [demoState, demoAction, demoPending] = useActionState<DemoState, FormData>(demoSignIn, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const { error: authError } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (authError) {
      setError("That email and password combination did not work.");
      setBusy(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="login-card">
      <div>
        <p className="eyebrow">Welcome</p>
        <h2>Sign in to Crystal People</h2>
        <p className="muted" style={{ margin: "8px 0 0" }}>
          {demoEnabled ? "Explore with a demo account, or sign in with your own." : "Use the account provided by your site administrator."}
        </p>
      </div>

      {notice && <p className="alert alert-warn" role="alert" style={{ margin: 0 }}><AlertTriangle size={16} aria-hidden="true" />{notice}</p>}

      {demoEnabled && (
        <form action={demoAction} className="demo-grid">
          <button className="demo-card" name="role" value="manager" type="submit" disabled={demoPending}>
            <span className="demo-icon manager"><UserCog size={21} aria-hidden="true" /></span>
            <span><strong>Continue as Manager</strong><small>Ritwik · Site Operations, Dhulagarh</small></span>
            {demoPending ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
          </button>
          <button className="demo-card" name="role" value="employee" type="submit" disabled={demoPending}>
            <span className="demo-icon employee"><HardHat size={21} aria-hidden="true" /></span>
            <span><strong>Continue as Employee</strong><small>Priya · Inventory Controller</small></span>
            {demoPending ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
          </button>
          {demoState?.error && <p className="alert alert-error" role="alert" style={{ margin: 0 }}><AlertTriangle size={16} aria-hidden="true" />{demoState.error}</p>}
        </form>
      )}

      {demoEnabled && <div className="divider">or sign in with email</div>}

      <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
        <label className="field">
          Email address
          <input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@crystalgroup.in" />
        </label>
        <label className="field">
          Password
          <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
        </label>
        {error && <p className="alert alert-error" role="alert" style={{ margin: 0 }}><AlertTriangle size={16} aria-hidden="true" />{error}</p>}
        <Button type="submit" size="lg" block disabled={busy}>
          {busy ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> Signing in…</> : <>Sign in <ArrowRight size={17} aria-hidden="true" /></>}
        </Button>
      </form>

      <p className="login-foot"><Lock size={13} aria-hidden="true" /> All people and data in this demo are fictional.</p>
    </div>
  );
}
