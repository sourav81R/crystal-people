"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function WorkspaceError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="card empty" role="alert">
      <div className="empty-icon" style={{ background: "var(--concern-bg)", color: "var(--concern)" }}><AlertTriangle size={22} aria-hidden="true" /></div>
      <h3>Something went wrong loading this page</h3>
      <p>Your data is safe. This is usually a brief connection problem.</p>
      <button type="button" className="btn btn-primary" style={{ marginTop: 18 }} onClick={reset}>
        <RotateCcw size={16} aria-hidden="true" /> Try again
      </button>
    </section>
  );
}
