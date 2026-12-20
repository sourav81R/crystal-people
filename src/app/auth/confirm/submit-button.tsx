"use client";

import { useFormStatus } from "react-dom";
import { ArrowRight, LoaderCircle } from "lucide-react";

/** Shows progress while the invite token is exchanged, so a slow network doesn't invite double taps. */
export function SetupButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={pending} aria-live="polite">
      {pending
        ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> Setting up…</>
        : <>Set up my account <ArrowRight size={17} aria-hidden="true" /></>}
    </button>
  );
}
