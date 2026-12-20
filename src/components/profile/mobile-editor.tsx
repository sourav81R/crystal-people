"use client";

import { useRef, useState, useTransition } from "react";
import { AlertTriangle, Check, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { formatMobile, mobileFieldValue, mobileProblem } from "@/lib/phone";
import { MobileInput } from "@/components/ui/mobile-input";
import { updateMyMobile } from "@/app/(workspace)/profile/actions";

/** The Mobile row on the profile page: shows the number, or lets the person add, change or remove it. */
export function MobileEditor({ initial }: { initial: string | null }) {
  const [mobile, setMobile] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const open = () => {
    setDraft(mobileFieldValue(mobile));
    setError("");
    setSaved(false);
    setEditing(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const save = (value: string) => {
    const problem = mobileProblem(value);
    if (problem) {
      setError(problem);
      return;
    }
    startTransition(async () => {
      const result = await updateMyMobile(value);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setMobile(result.mobile);
      setEditing(false);
      setSaved(true);
    });
  };

  if (!editing) {
    return (
      <span className="mobile-view">
        {mobile ? <span>{formatMobile(mobile)}</span> : <span className="mobile-empty">Not added</span>}
        {saved && <span className="mobile-saved" role="status"><Check size={14} aria-hidden="true" /> Saved</span>}
        <button type="button" className="mobile-edit" onClick={open}>
          {mobile ? <><Pencil size={14} aria-hidden="true" /> Change</> : <><Plus size={14} aria-hidden="true" /> Add</>}
        </button>
      </span>
    );
  }

  return (
    <form className="mobile-form" onSubmit={(e) => { e.preventDefault(); save(draft); }} noValidate>
      <MobileInput
        ref={inputRef}
        autoComplete="tel-national"
        value={draft}
        onValueChange={(digits) => { setDraft(digits); setError(""); }}
        onBlur={() => setError(mobileProblem(draft))}
        onKeyDown={(e) => { if (e.key === "Escape") setEditing(false); }}
        placeholder="10-digit mobile"
        aria-label="Mobile number, 10 digits"
        invalid={!!error}
        aria-describedby="mobile-help"
        disabled={busy}
      />
      <div className="mobile-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? <><LoaderCircle size={14} className="spin" aria-hidden="true" /> Saving…</> : "Save"}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(false)} disabled={busy}>Cancel</button>
        {mobile && (
          <button type="button" className="btn btn-ghost btn-sm mobile-remove" onClick={() => save("")} disabled={busy}>
            <Trash2 size={14} aria-hidden="true" /> Remove
          </button>
        )}
      </div>
      {error
        ? <p className="mobile-error" id="mobile-help" role="alert"><AlertTriangle size={14} aria-hidden="true" /> {error}</p>
        : <p className="mobile-help" id="mobile-help">Only you and your manager can see it.</p>}
    </form>
  );
}
