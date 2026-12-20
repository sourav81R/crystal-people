"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Eye, EyeOff, HardHat, LoaderCircle, Lock, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { demoSignIn, type DemoState } from "./actions";

export function LoginPanel({ demoEnabled, notice }: { demoEnabled: boolean; notice?: string }) {
  const router = useRouter();
  const [demoState, demoAction, demoPending] = useActionState<DemoState, FormData>(demoSignIn, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  // Which demo card was pressed, so only that card shows the spinner.
  const [chosen, setChosen] = useState<"manager" | "employee" | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    // The Supabase browser client (~57 KB) loads only when someone signs in with email,
    // so the login page itself stays light on phones.
    const { createClient } = await import("@/lib/supabase/client");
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
        <form action={demoAction} className="demo-grid" aria-labelledby="demo-title">
          <p id="demo-title" className="demo-title">Try the demo, no password needed</p>
          <button
            className={`demo-card${demoPending && chosen !== "manager" ? " is-muted" : ""}`}
            name="role"
            value="manager"
            type="submit"
            disabled={demoPending}
            aria-busy={demoPending && chosen === "manager"}
            onClick={() => setChosen("manager")}
          >
            <span className="demo-icon manager"><UserCog size={21} aria-hidden="true" /></span>
            <span><strong>Continue as Manager</strong><small>{demoPending && chosen === "manager" ? "Signing you in…" : "Ritwik · Site Operations, Dhulagarh"}</small></span>
            {demoPending && chosen === "manager" ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
          </button>
          <button
            className={`demo-card${demoPending && chosen !== "employee" ? " is-muted" : ""}`}
            name="role"
            value="employee"
            type="submit"
            disabled={demoPending}
            aria-busy={demoPending && chosen === "employee"}
            onClick={() => setChosen("employee")}
          >
            <span className="demo-icon employee"><HardHat size={21} aria-hidden="true" /></span>
            <span><strong>Continue as Employee</strong><small>{demoPending && chosen === "employee" ? "Signing you in…" : "Priya · Inventory Controller"}</small></span>
            {demoPending && chosen === "employee" ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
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
          <span className="password-wrap">
            <input
              className="input"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
              onBlur={() => setCapsLock(false)}
              placeholder="Your password"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </span>
          {capsLock && <span className="field-hint caps-hint" role="status"><AlertTriangle size={13} aria-hidden="true" /> Caps Lock is on</span>}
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
