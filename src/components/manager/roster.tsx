"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowUpRight, CircleCheck, Clock3, FileX2, History, LoaderCircle, Lock, LogOut, RotateCcw, Search, SquarePen, Trash2, TriangleAlert, UserMinus, UserX, Users, X,
} from "lucide-react";
import type { RemovedMember, TeamMember } from "@/types/domain";
import { Avatar } from "@/components/ui/avatar";
import { FilterSelect } from "@/components/ui/filter-select";
import { Delta, ScorePill } from "@/components/ui/score";
import { formatMobile, mobileMatches } from "@/lib/phone";
import { deleteRemovedMembers, removeTeamMembers, restoreTeamMembers } from "@/app/(workspace)/manager/team-actions";

export type RosterEntry = {
  member: TeamMember;
  /** Overall score for the selected cycle, if reviewed. */
  cycleScore: number | null;
  /** Most recent overall score (any month) and its change from the review before it. */
  lastScore: number | null;
  lastDelta: number | null;
};

type Filter = "all" | "pending" | "done" | "removed";
type Pending = { action: "remove" | "restore" | "delete"; ids: string[] };
type Toast = { message: string; undo?: Pending; tone: "ok" | "error" };

const removedOn = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));

const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);

export function Roster({
  entries,
  month,
  mode = "cycle",
  removed = [],
  protectedIds = [],
}: {
  entries: RosterEntry[];
  month: string;
  mode?: "cycle" | "directory";
  removed?: RemovedMember[];
  protectedIds?: string[];
}) {
  const [query, setQuery] = useState("");
  const [site, setSite] = useState("all");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState<Filter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<Pending | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, startTransition] = useTransition();
  // Permanent delete needs an explicit "I understand" tick before the button unlocks.
  const [ackFor, setAckFor] = useState<Pending | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // If the last removed person is restored, the Removed tab disappears: fall back to All.
  const view: Filter = status === "removed" && removed.length === 0 ? "all" : status;
  const showingRemoved = view === "removed";
  const isProtected = useMemo(() => new Set(protectedIds), [protectedIds]);
  const names = useMemo(() => {
    const map = new Map<string, string>();
    for (const { member } of entries) map.set(member.id, member.full_name);
    for (const person of removed) map.set(person.id, person.full_name);
    return map;
  }, [entries, removed]);

  const allPeople = useMemo(() => [...entries.map((e) => e.member), ...removed], [entries, removed]);
  const sites = useMemo(() => [...new Set(allPeople.map((m) => m.site).filter(Boolean))] as string[], [allPeople]);
  const departments = useMemo(() => [...new Set(allPeople.map((m) => m.department).filter(Boolean))].sort() as string[], [allPeople]);

  // A search with 3+ digits also finds people by any part of their mobile number.
  const byMobile = (member: TeamMember) => mobileMatches(member.mobile, query);
  const matches = (member: TeamMember) => {
    const text = `${member.full_name} ${member.job_title ?? ""} ${member.department ?? ""}`.toLowerCase();
    if (query.trim() && !text.includes(query.trim().toLowerCase()) && !byMobile(member)) return false;
    if (site !== "all" && member.site !== site) return false;
    if (department !== "all" && member.department !== department) return false;
    return true;
  };
  const visible = entries.filter(({ member, cycleScore }) => {
    if (!matches(member)) return false;
    if (mode === "cycle" && view === "pending" && cycleScore !== null) return false;
    if (mode === "cycle" && view === "done" && cycleScore === null) return false;
    return true;
  });
  const visibleRemoved = removed.filter(matches);
  const pendingCount = entries.filter((e) => e.cycleScore === null).length;

  // Selection only ever holds people in the current tab who can be changed.
  const selectable = showingRemoved
    ? visibleRemoved.map((m) => m.id)
    : visible.map((e) => e.member.id).filter((id) => !isProtected.has(id));
  const tabIds = new Set(showingRemoved ? removed.map((m) => m.id) : entries.map((e) => e.member.id));
  const chosen = [...selected].filter((id) => tabIds.has(id) && !isProtected.has(id));
  const allChosen = selectable.length > 0 && selectable.every((id) => selected.has(id));
  const someChosen = !allChosen && selectable.some((id) => selected.has(id));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allChosen) selectable.forEach((id) => next.delete(id));
      else selectable.forEach((id) => next.add(id));
      return next;
    });
  const changeTab = (value: Filter) => {
    setStatus(value);
    setSelected(new Set());
  };

  // The confirmation is a real modal dialog: focus is trapped and Esc closes it.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirm && !dialog.open) {
      dialog.showModal();
      // Safe default: Cancel has focus, so an accidental Enter never removes anyone.
      dialog.querySelector<HTMLButtonElement>("[data-autofocus]")?.focus();
    }
    if (!confirm && dialog.open) dialog.close();
  }, [confirm]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.undo ? 9000 : 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const label = (ids: string[]) => (ids.length === 1 ? names.get(ids[0]) ?? "1 person" : people(ids.length));

  function run({ action, ids }: Pending, fromUndo = false) {
    startTransition(async () => {
      const result =
        action === "remove" ? await removeTeamMembers(ids)
        : action === "delete" ? await deleteRemovedMembers(ids)
        : await restoreTeamMembers(ids);
      setConfirm(null);
      if (!result.ok) {
        setToast({ tone: "error", message: result.message });
        return;
      }
      setSelected(new Set());
      const done = result.changed;
      if (done.length === 0) {
        setToast({ tone: "error", message: "Nothing changed. The list may already be up to date." });
        return;
      }
      const who = label(done);
      if (action === "delete") {
        setToast({ tone: "ok", message: `${who} ${done.length === 1 ? "was" : "were"} deleted permanently.` });
        return;
      }
      setToast(
        action === "remove"
          ? { tone: "ok", message: `${who} ${done.length === 1 ? "was" : "were"} removed from your team.`, undo: { action: "restore", ids: done } }
          : { tone: "ok", message: `${who} ${done.length === 1 ? "is" : "are"} back on your team.`, undo: fromUndo ? undefined : { action: "remove", ids: done } },
      );
    });
  }

  const confirmNames = confirm ? confirm.ids.map((id) => names.get(id)).filter(Boolean) as string[] : [];
  const removing = confirm?.action === "remove";
  const deleting = confirm?.action === "delete";
  const understood = confirm !== null && ackFor === confirm;

  const segments: [Filter, string][] =
    mode === "cycle"
      ? [["all", "All"], ["pending", `Pending (${pendingCount})`], ["done", "Done"]]
      : [["all", `Current (${entries.length})`]];
  if (removed.length > 0) segments.push(["removed", `Removed (${removed.length})`]);

  const emptyList = showingRemoved ? visibleRemoved.length === 0 : visible.length === 0;

  return (
    <section className="card roster-card">
      <div className="toolbar">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <span className="visually-hidden">Search team members</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, role, department or mobile" />
        </label>
        {sites.length > 1 && (
          <FilterSelect
            label="Filter by site"
            value={site}
            onChange={setSite}
            options={[{ value: "all", label: "All sites" }, ...sites.map((s) => ({ value: s, label: s }))]}
          />
        )}
        <FilterSelect
          label="Filter by department"
          value={department}
          onChange={setDepartment}
          options={[{ value: "all", label: "All departments" }, ...departments.map((d) => ({ value: d, label: d }))]}
        />
        {segments.length > 1 && (
          <div className="segmented" role="group" aria-label="Filter the list">
            {segments.map(([value, text]) => (
              <button key={value} type="button" aria-pressed={view === value} onClick={() => changeTab(value)}>{text}</button>
            ))}
          </div>
        )}
      </div>

      {showingRemoved && (
        <p className="roster-note">
          <UserMinus size={16} aria-hidden="true" />
          Removed people can&apos;t sign in and don&apos;t count in your team totals. Their review history is kept: restore them anytime, or delete them permanently.
        </p>
      )}

      {/* Phones hide the column header, so select-all lives in its own row there. */}
      {selectable.length > 0 && (
        <label className="roster-selectall">
          <input type="checkbox" className="check" checked={allChosen} ref={(el) => { if (el) el.indeterminate = someChosen; }} onChange={toggleAll} />
          Select all ({selectable.length})
        </label>
      )}

      <div className="roster-head roster-manage">
        <span>
          <input
            type="checkbox"
            className="check"
            aria-label={allChosen ? "Clear selection" : "Select everyone in this list"}
            checked={allChosen}
            disabled={selectable.length === 0}
            ref={(el) => { if (el) el.indeterminate = someChosen; }}
            onChange={toggleAll}
          />
        </span>
        <span aria-hidden="true">Team member</span>
        <span className="col-dept" aria-hidden="true">Department</span>
        <span className="col-site" aria-hidden="true">Site</span>
        <span aria-hidden="true">{showingRemoved ? "Status" : mode === "cycle" ? "This cycle" : "Latest score"}</span>
        <span />
      </div>

      {emptyList ? (
        <div className="empty">
          <div className="empty-icon"><Users size={22} aria-hidden="true" /></div>
          <h3>{showingRemoved ? "No one matches these filters" : entries.length === 0 ? "No team members yet" : "No one matches these filters"}</h3>
          <p>{entries.length === 0 && !showingRemoved ? "Add a team member to get started." : "Try clearing the search or choosing a different filter."}</p>
        </div>
      ) : showingRemoved ? (
        <ul className="roster-list">
          {visibleRemoved.map((person) => (
            <li className={`roster-row roster-manage is-removed${selected.has(person.id) ? " is-selected" : ""}`} key={person.id}>
              <span className="col-check">
                <input type="checkbox" className="check" checked={selected.has(person.id)} onChange={() => toggle(person.id)} aria-label={`Select ${person.full_name}`} />
              </span>
              <Link className="person" href={`/manager/employees/${person.id}`}>
                <Avatar name={person.full_name} />
                <span className="person-copy">
                  <strong>{person.full_name}</strong>
                  <small>{person.job_title ?? "Team member"}{byMobile(person) && person.mobile && <span className="mobile-hit"> · {formatMobile(person.mobile)}</span>}</small>
                </span>
              </Link>
              <span className="cell-muted col-dept">{person.department ?? "—"}</span>
              <span className="cell-muted col-site">{person.site?.split(",")[0] ?? "—"}</span>
              <span className="col-status"><span className="status removed"><UserMinus size={15} aria-hidden="true" /> Removed {removedOn(person.removed_at)}</span></span>
              <span className="row-actions">
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => run({ action: "restore", ids: [person.id] })}>
                  <RotateCcw size={14} aria-hidden="true" /> Restore
                </button>
                <button
                  type="button"
                  className="delete-icon-btn"
                  title="Delete permanently"
                  aria-label={`Delete ${person.full_name} permanently`}
                  disabled={busy}
                  onClick={() => setConfirm({ action: "delete", ids: [person.id] })}
                >
                  <Trash2 size={17} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="roster-list">
          {visible.map(({ member, cycleScore, lastScore, lastDelta }) => {
            const done = cycleScore !== null;
            const locked = isProtected.has(member.id);
            const reviewHref = `/manager/reviews/new?employee_id=${member.id}&month=${month}`;
            return (
              <li className={`roster-row roster-manage${selected.has(member.id) ? " is-selected" : ""}`} key={member.id}>
                <span className="col-check">
                  <input
                    type="checkbox"
                    className="check"
                    checked={selected.has(member.id)}
                    disabled={locked}
                    onChange={() => toggle(member.id)}
                    aria-label={locked ? `${member.full_name} is the demo sign-in account and can't be selected` : `Select ${member.full_name}`}
                  />
                </span>
                <Link className="person" href={`/manager/employees/${member.id}`}>
                  <Avatar name={member.full_name} />
                  <span className="person-copy">
                    <strong>{member.full_name}{locked && <span className="demo-tag">Demo login</span>}</strong>
                    <small>{member.job_title ?? "Team member"}{byMobile(member) && member.mobile && <span className="mobile-hit"> · {formatMobile(member.mobile)}</span>}</small>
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
                    <Link className="btn btn-secondary btn-sm history-btn" href={`/manager/employees/${member.id}`} aria-label={`View ${member.full_name}’s history`}>
                      <span className="btn-label">View history</span> <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                  {locked ? (
                    <span className="delete-icon-btn is-locked" title="Demo sign-in account: kept so the demo always works" role="img" aria-label="Demo sign-in account, can't be removed">
                      <Lock size={16} aria-hidden="true" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="delete-icon-btn"
                      title="Remove from team"
                      aria-label={`Remove ${member.full_name} from your team`}
                      disabled={busy}
                      onClick={() => setConfirm({ action: "remove", ids: [member.id] })}
                    >
                      <Trash2 size={17} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {/* Bulk bar: appears once at least one person is ticked. */}
      {chosen.length > 0 && (
        <div className="bulk-bar" role="region" aria-label="Selected team members">
          <span className="bulk-count"><b>{chosen.length}</b> selected</span>
          {showingRemoved ? (
            <>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => run({ action: "restore", ids: chosen })}>
                {busy ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <RotateCcw size={15} aria-hidden="true" />} Restore
              </button>
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setConfirm({ action: "delete", ids: chosen })}>
                <Trash2 size={15} aria-hidden="true" /> Delete
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setConfirm({ action: "remove", ids: chosen })}>
              <Trash2 size={15} aria-hidden="true" /> Remove selected
            </button>
          )}
          <button type="button" className="bulk-clear" onClick={() => setSelected(new Set())} aria-label="Clear selection">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="confirm-dialog"
        aria-labelledby="confirm-title"
        onCancel={(e) => { e.preventDefault(); if (!busy) setConfirm(null); }}
        onClick={(e) => { if (e.target === e.currentTarget && !busy) setConfirm(null); }}
      >
        {confirm && (
          <div className="confirm-body">
            <button type="button" className="confirm-close" aria-label="Close" onClick={() => setConfirm(null)} disabled={busy}>
              <X size={18} aria-hidden="true" />
            </button>
            <span className={`confirm-icon${removing || deleting ? " danger" : ""}`} aria-hidden="true">
              {deleting ? <Trash2 size={26} /> : removing ? <UserMinus size={26} /> : <RotateCcw size={26} />}
            </span>
            <div className="confirm-heading">
              <h2 id="confirm-title">
                {deleting
                  ? confirm.ids.length === 1 ? "Delete permanently?" : `Delete ${people(confirm.ids.length)} permanently?`
                  : confirm.ids.length === 1 ? "Remove from your team?" : `Remove ${people(confirm.ids.length)}?`}
              </h2>
              {confirm.ids.length === 1 ? (
                <p className="confirm-person">{confirmNames[0] ?? "This person"}</p>
              ) : (
                <ul className="confirm-names">
                  {confirmNames.slice(0, 6).map((name) => <li key={name}>{name}</li>)}
                  {confirmNames.length > 6 && <li className="more">+{confirmNames.length - 6} more</li>}
                </ul>
              )}
            </div>
            {deleting ? (
              <>
                <ul className="confirm-points">
                  <li><span className="pt-icon warn" aria-hidden="true"><UserX size={15} /></span>Their account, profile and photo are deleted.</li>
                  <li><span className="pt-icon warn" aria-hidden="true"><FileX2 size={15} /></span>Every past review and its AI feedback is deleted.</li>
                  <li><span className="pt-icon danger" aria-hidden="true"><TriangleAlert size={15} /></span><span><b>This can&apos;t be undone</b> and they can&apos;t be restored.</span></li>
                </ul>
                <label className="confirm-ack">
                  <input type="checkbox" className="check" checked={understood} onChange={(e) => setAckFor(e.target.checked ? confirm : null)} disabled={busy} />
                  I understand {confirm.ids.length === 1 ? "this person" : "these people"} will be deleted forever.
                </label>
              </>
            ) : (
              <ul className="confirm-points">
                <li><span className="pt-icon warn" aria-hidden="true"><LogOut size={15} /></span>They leave your team list and can&apos;t sign in.</li>
                <li><span className="pt-icon ok" aria-hidden="true"><History size={15} /></span>Every past review is kept.</li>
                <li><span className="pt-icon info" aria-hidden="true"><RotateCcw size={15} /></span><span>Restore anytime from the <b>Removed</b> tab.</span></li>
              </ul>
            )}
            <div className="confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirm(null)} disabled={busy} data-autofocus>Cancel</button>
              {deleting ? (
                <button type="button" className="btn btn-danger" onClick={() => run(confirm)} disabled={busy || !understood}>
                  {busy ? <><LoaderCircle size={16} className="spin" aria-hidden="true" /> Deleting…</> : <><Trash2 size={16} aria-hidden="true" /> Delete permanently</>}
                </button>
              ) : (
                <button type="button" className="btn btn-danger" onClick={() => run(confirm)} disabled={busy}>
                  {busy ? <><LoaderCircle size={16} className="spin" aria-hidden="true" /> Removing…</> : <><Trash2 size={16} aria-hidden="true" /> Remove from team</>}
                </button>
              )}
            </div>
          </div>
        )}
      </dialog>

      <div className="toast-region" aria-live="polite">
        {toast && (
          <div className={`toast${toast.tone === "error" ? " error" : ""}`} role="status">
            {toast.tone === "error" ? <X size={17} aria-hidden="true" /> : <CircleCheck size={17} aria-hidden="true" />}
            <span>{toast.message}</span>
            {toast.undo && (
              <button type="button" className="toast-undo" disabled={busy} onClick={() => { const undo = toast.undo!; setToast(null); run(undo, true); }}>
                Undo
              </button>
            )}
            <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => setToast(null)}><X size={15} aria-hidden="true" /></button>
          </div>
        )}
      </div>
    </section>
  );
}
