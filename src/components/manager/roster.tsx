"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CircleCheck, Clock3, Search, SquarePen, Users } from "lucide-react";
import type { TeamMember } from "@/types/domain";
import { Avatar } from "@/components/ui/avatar";
import { Delta, ScorePill } from "@/components/ui/score";

export type RosterEntry = {
  member: TeamMember;
  /** Overall score for the selected cycle, if reviewed. */
  cycleScore: number | null;
  /** Most recent overall score (any month) and its change from the review before it. */
  lastScore: number | null;
  lastDelta: number | null;
};

type Filter = "all" | "pending" | "done";

export function Roster({ entries, month, mode = "cycle" }: { entries: RosterEntry[]; month: string; mode?: "cycle" | "directory" }) {
  const [query, setQuery] = useState("");
  const [site, setSite] = useState("all");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState<Filter>("all");

  const sites = useMemo(() => [...new Set(entries.map((e) => e.member.site).filter(Boolean))] as string[], [entries]);
  const departments = useMemo(() => [...new Set(entries.map((e) => e.member.department).filter(Boolean))].sort() as string[], [entries]);

  const visible = entries.filter(({ member, cycleScore }) => {
    const text = `${member.full_name} ${member.job_title ?? ""} ${member.department ?? ""}`.toLowerCase();
    if (query && !text.includes(query.trim().toLowerCase())) return false;
    if (site !== "all" && member.site !== site) return false;
    if (department !== "all" && member.department !== department) return false;
    if (mode === "cycle" && status === "pending" && cycleScore !== null) return false;
    if (mode === "cycle" && status === "done" && cycleScore === null) return false;
    return true;
  });
  const pendingCount = entries.filter((e) => e.cycleScore === null).length;

  return (
    <section className="card" style={{ overflow: "hidden" }}>
      <div className="toolbar">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <span className="visually-hidden">Search team members</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, role or department" />
        </label>
        {sites.length > 1 && (
          <select className="select" value={site} onChange={(e) => setSite(e.target.value)} aria-label="Filter by site">
            <option value="all">All sites</option>
            {sites.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
        <select className="select" value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Filter by department">
          <option value="all">All departments</option>
          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        {mode === "cycle" && (
          <div className="segmented" role="group" aria-label="Filter by review status">
            {([["all", "All"], ["pending", `Pending (${pendingCount})`], ["done", "Done"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>{label}</button>
            ))}
          </div>
        )}
      </div>

      <div className="roster-head" aria-hidden="true">
        <span>Team member</span>
        <span className="col-dept">Department</span>
        <span className="col-site">Site</span>
        <span>{mode === "cycle" ? "This cycle" : "Latest score"}</span>
        <span />
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <div className="empty-icon"><Users size={22} aria-hidden="true" /></div>
          <h3>{entries.length === 0 ? "No team members yet" : "No one matches these filters"}</h3>
          <p>{entries.length === 0 ? "Run the demo seed after applying the Supabase migrations." : "Try clearing the search or choosing a different filter."}</p>
        </div>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {visible.map(({ member, cycleScore, lastScore, lastDelta }) => {
            const done = cycleScore !== null;
            const reviewHref = `/manager/reviews/new?employee_id=${member.id}&month=${month}`;
            return (
              <li className="roster-row" key={member.id}>
                <Link className="person" href={`/manager/employees/${member.id}`}>
                  <Avatar name={member.full_name} />
                  <span className="person-copy">
                    <strong>{member.full_name}</strong>
                    <small>{member.job_title ?? "Team member"}</small>
                  </span>
                </Link>
                <span className="cell-muted col-dept">{member.department ?? "—"}</span>
                <span className="cell-muted col-site">{member.site?.split(",")[0] ?? "—"}</span>
                <span className="col-status">
                  {mode === "cycle" ? (
                    done ? (
                      <span className="status done"><CircleCheck size={15} aria-hidden="true" /> Done · {cycleScore!.toFixed(2)}</span>
                    ) : (
                      <span className="status pending"><Clock3 size={15} aria-hidden="true" /> Pending</span>
                    )
                  ) : lastScore !== null ? (
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                      <ScorePill score={lastScore} />
                      <Delta value={lastDelta} />
                    </span>
                  ) : (
                    <span className="muted" style={{ fontSize: 13.5 }}>No reviews yet</span>
                  )}
                </span>
                <span className="row-actions">
                  {mode === "cycle" ? (
                    done ? (
                      <Link className="edit-icon-btn" href={reviewHref} aria-label={`Edit ${member.full_name}’s review`} title="Edit review">
                        <SquarePen size={17} strokeWidth={2.2} aria-hidden="true" />
                      </Link>
                    ) : (
                      <Link className="btn btn-primary btn-sm" href={reviewHref}>
                        Start review <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    )
                  ) : (
                    <Link className="btn btn-secondary btn-sm" href={`/manager/employees/${member.id}`}>
                      View history <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
