"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { currentMonth, monthLabel, shiftMonth } from "@/lib/dates";

/** Step between review cycles; future months are not selectable. */
export function MonthPicker({ month }: { month: string }) {
  const router = useRouter();
  const latest = currentMonth();
  const go = (value: string) => router.push(value === latest ? "/manager" : `/manager?month=${value}`);
  return (
    <div className="hero-actions" style={{ marginTop: 0, alignItems: "center" }}>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => go(shiftMonth(month, -1))} aria-label="Previous cycle">
        <ChevronLeft size={16} aria-hidden="true" />
      </button>
      <span style={{ minWidth: 130, textAlign: "center", fontWeight: 600 }} aria-live="polite">{monthLabel(`${month}-01`)}</span>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => go(shiftMonth(month, 1))} disabled={month >= latest} aria-label="Next cycle">
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
