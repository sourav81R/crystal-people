"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, RotateCcw, UserMinus } from "lucide-react";
import { restoreTeamMembers } from "@/app/(workspace)/manager/team-actions";

/** Shown on a removed person's history page: their reviews stay readable, and one click brings them back. */
export function RestoreBanner({ id, name, removedOn }: { id: string; name: string; removedOn: string }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const first = name.split(" ")[0];

  return (
    <div className="restore-banner" role="status">
      <span className="restore-banner-icon" aria-hidden="true"><UserMinus size={20} /></span>
      <div>
        <strong>{name} was removed from your team on {removedOn}.</strong>
        <p>Their review history is kept below. {first} can&apos;t sign in and won&apos;t get new reviews until restored.</p>
        {error && <p className="restore-banner-error">{error}</p>}
      </div>
      <button
        type="button"
        className="btn btn-primary"
        disabled={busy}
        onClick={() =>
          startTransition(async () => {
            setError("");
            const result = await restoreTeamMembers([id]);
            if (!result.ok) setError(result.message);
          })
        }
      >
        {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <RotateCcw size={16} aria-hidden="true" />} Restore to team
      </button>
    </div>
  );
}
