"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, ArrowRight, Check, CircleCheck, ClipboardList, Info, LoaderCircle, RotateCcw, ShieldCheck, Sparkles, Target, TrendingUp,
} from "lucide-react";
import type { Dimension, Review, ScoreSet, TeamMember } from "@/types/domain";
import { reviewSchema, type AiDraft } from "@/lib/validation";
import { averageScore, DIMENSIONS, SCALE_LABELS } from "@/lib/scores";
import { currentMonth, shortMonthLabel } from "@/lib/dates";
import { Avatar } from "@/components/ui/avatar";
import { BandChip } from "@/components/ui/score";
import { Button } from "@/components/ui/button";

type Props = {
  employees: TeamMember[];
  employee: TeamMember | null;
  month: string;
  review?: Review;
  /** Earlier reviews for this employee, newest first. */
  history: Review[];
  nextPending: TeamMember | null;
  reviewedIds: string[];
};

const NOTE_EXAMPLES = ["zero pick errors", "3 late arrivals", "trained new joiner on WMS", "missed one temp log", "covered extra shift at peak"];
const SHORT_LABELS = ["", "Urgent", "Below", "Meets", "Strong", "Top"];
const DIMENSION_NAMES: Record<string, string> = { output_quality: "Output quality", attendance: "Attendance", teamwork: "Teamwork", overall: "Overall" };

type AiState = { status: "idle" } | { status: "loading" } | { status: "error"; message: string } | { status: "done"; draft: AiDraft };

export default function ReviewForm({ employees, employee, month, review, history, nextPending, reviewedIds }: Props) {
  const router = useRouter();
  const [saved, setSaved] = useState<Review | undefined>(review);
  const [scores, setScores] = useState<Record<Dimension, number>>({
    output_quality: review?.output_quality ?? 0,
    attendance: review?.attendance ?? 0,
    teamwork: review?.teamwork ?? 0,
  });
  const [comment, setComment] = useState(review?.comment ?? "");
  const [notes, setNotes] = useState("");
  const [ai, setAi] = useState<AiState>({ status: "idle" });
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const complete = scores.output_quality > 0 && scores.attendance > 0 && scores.teamwork > 0;
  const overall = complete ? averageScore(scores.output_quality, scores.attendance, scores.teamwork) : null;
  const last = history[0] as ScoreSet | undefined;
  const firstName = employee?.full_name.split(" ")[0];

  // Changing person or month reloads the page so an existing review opens in edit mode.
  function selectEmployee(id: string) {
    router.push(id ? `/manager/reviews/new?employee_id=${id}&month=${month}` : `/manager/reviews/new?month=${month}`);
  }
  function selectMonth(value: string) {
    if (value) router.push(`/manager/reviews/new?${employee ? `employee_id=${employee.id}&` : ""}month=${value}`);
  }

  async function requestDraft() {
    if (!employee || !complete) return;
    setAi({ status: "loading" });
    setConfirmReplace(false);
    try {
      const response = await fetch("/api/ai/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employee_id: employee.id, review_month: month, ...scores, notes }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "AI drafting is unavailable.");
      setAi({ status: "done", draft: json.data });
    } catch (e) {
      setAi({ status: "error", message: e instanceof Error ? e.message : "AI drafting is unavailable." });
    }
  }

  function applyDraft(text: string) {
    if (comment.trim() && !confirmReplace) return setConfirmReplace(true);
    setComment(text);
    setConfirmReplace(false);
  }

  function appendPlan(plan: string[]) {
    const block = `Next month:\n${plan.map((item) => `• ${item}`).join("\n")}`;
    setComment((current) => (current.trim() ? `${current.trim()}\n\n${block}` : block).slice(0, 2000));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const parsed = reviewSchema.safeParse({ ...scores, employee_id: employee?.id ?? "", review_month: month, comment });
    if (!parsed.success) {
      setError(!employee ? "Choose a team member first." : !complete ? "Score all three areas before saving." : "Write some feedback before saving.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(saved ? `/api/reviews/${saved.id}` : "/api/reviews", {
        method: saved ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(saved ? { ...scores, comment, expected_revision: saved.revision } : parsed.data),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not save the review.");
      setSaved(json.data);
      setSuccess(saved ? "Changes saved. The updated review is live on their timeline." : `Review saved. ${firstName} can see it now.`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="review-layout" noValidate>
      <div className="form-stack">
        {/* Step 1: who and when */}
        <section className="card card-pad">
          <div className="step-head">
            <span className="step-num">1</span>
            <span><strong>Who and when</strong><small>Choosing someone opens their existing review for the month, if there is one.</small></span>
          </div>
          <div className="field-row">
            <label className="field">
              Team member
              <select className="select" style={{ width: "100%", height: 44 }} value={employee?.id ?? ""} onChange={(e) => selectEmployee(e.target.value)}>
                <option value="">Choose a team member…</option>
                {employees.map((p) => (
                  <option key={p.id} value={p.id}>
                    {reviewedIds.includes(p.id) ? "✓ " : ""}{p.full_name} · {p.job_title ?? p.department ?? "Team member"}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Review month
              <input className="input" type="month" value={month} max={currentMonth()} onChange={(e) => selectMonth(e.target.value)} />
            </label>
          </div>
          {employee && (
            <div className="selected-person">
              <Avatar name={employee.full_name} />
              <span className="person-copy" style={{ flex: 1 }}>
                <strong>{employee.full_name}</strong>
                <small>{[employee.job_title, employee.site].filter(Boolean).join(" · ")}</small>
              </span>
              {saved ? <span className="chip tone-good">Editing · rev. {saved.revision}</span> : <span className="chip">New review</span>}
            </div>
          )}
        </section>

        {/* Step 2: scores */}
        <section className="card card-pad">
          <div className="step-head">
            <span className="step-num">2</span>
            <span><strong>Score the month</strong><small>1 = needs urgent support · 3 = meets expectations · 5 = outstanding</small></span>
          </div>
          {DIMENSIONS.map(({ key, label, hint }) => (
            <fieldset className="score-field" key={key} disabled={!employee}>
              <div className="score-field-head">
                <legend>{label}</legend>
                <span className="score-current" aria-live="polite">
                  {scores[key] ? SCALE_LABELS[scores[key]] : last ? `Last month: ${last[key]}/5` : ""}
                </span>
              </div>
              <p className="score-field-hint">{hint}</p>
              <div className="score-options">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label className="score-option" key={n}>
                    <input
                      type="radio"
                      name={key}
                      value={n}
                      checked={scores[key] === n}
                      onChange={() => setScores((current) => ({ ...current, [key]: n }))}
                      aria-label={`${label}: ${n}, ${SCALE_LABELS[n]}`}
                    />
                    <span>
                      {n}
                      <small>{SHORT_LABELS[n]}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </section>

        {/* Step 3: feedback */}
        <section className="card card-pad">
          <div className="step-head">
            <span className="step-num">3</span>
            <span><strong>Written feedback</strong><small>Shown to the employee exactly as written. Use the copilot or write your own.</small></span>
          </div>
          <label className="field">
            <span className="visually-hidden">Written feedback</span>
            <textarea
              className="textarea"
              rows={7}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What went well, what to improve, and one clear step for next month…"
              disabled={!employee}
            />
            <span className="field-meta"><span>Visible to {firstName ?? "the employee"}</span><span className="num">{comment.length}/2000</span></span>
          </label>
        </section>

        {error && <p className="alert alert-error" role="alert"><AlertTriangle size={17} aria-hidden="true" />{error}</p>}
        {success && (
          <div className="alert alert-success" role="status" style={{ justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ display: "flex", gap: 10, alignItems: "center" }}><CircleCheck size={18} aria-hidden="true" />{success}</span>
            {nextPending && (
              <Link className="btn btn-primary btn-sm" href={`/manager/reviews/new?employee_id=${nextPending.id}&month=${month}`}>
                Next: {nextPending.full_name} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
        <div className="form-footer">
          <Link className="link" href={employee ? `/manager/employees/${employee.id}` : "/manager"}>
            {employee ? `View ${firstName}'s history` : "Back to overview"}
          </Link>
          <Button type="submit" size="lg" disabled={busy || !employee}>
            {busy ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> Saving…</> : <><Check size={17} aria-hidden="true" /> {saved ? "Save changes" : "Submit review"}</>}
          </Button>
        </div>
      </div>

      <aside className="aside-stack">
        {/* Live overall */}
        <section className="card overall-card" aria-live="polite">
          <div className="overall-top">
            <div>
              <p className="eyebrow" style={{ color: "var(--text-3)" }}>Overall</p>
              <div className="overall-score">{overall !== null ? overall.toFixed(2) : "—"}<small> / 5</small></div>
            </div>
            {overall !== null && <BandChip score={overall} />}
          </div>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${((overall ?? 0) / 5) * 100}%`, background: "var(--ink-900)" }} /></div>
          <span className="muted" style={{ fontSize: 13 }}>Equal-weight average of the three areas. The database stores the same calculation.</span>
          {history.length > 0 && (
            <div>
              <p className="muted history-title"><TrendingUp size={13} aria-hidden="true" /> Previous months</p>
              <div className="history-strip">
                {history.slice(0, 4).map((r) => (
                  <span key={r.id}>{shortMonthLabel(r.review_month)} · {averageScore(r.output_quality, r.attendance, r.teamwork).toFixed(2)}</span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Review Copilot */}
        <section className="card copilot" aria-labelledby="copilot-title">
          <div className="copilot-head">
            <span className="ai-badge"><Sparkles size={18} aria-hidden="true" /></span>
            <span>
              <strong id="copilot-title">Review Copilot</strong>
              <small>Your rough notes → fair, specific feedback</small>
            </span>
          </div>
          <div className="copilot-body">
            <label className="field" style={{ fontSize: 13.5 }}>
              What did you see this month?
              <textarea
                className="textarea"
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Shorthand is fine, e.g. “late 3 days, no pick errors, helped at dock during peak”"
                disabled={!employee}
              />
            </label>
            <div className="example-chips" aria-label="Example notes">
              {NOTE_EXAMPLES.map((example) => (
                <button key={example} type="button" disabled={!employee} onClick={() => setNotes((n) => (n.trim() ? `${n.trim()}, ${example}` : example))}>
                  + {example}
                </button>
              ))}
            </div>
            <Button type="button" variant="ai" block onClick={requestDraft} disabled={!employee || !complete || ai.status === "loading"}>
              {ai.status === "loading" ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> Thinking…</> : <><Sparkles size={17} aria-hidden="true" /> {ai.status === "done" ? "Regenerate" : "Draft feedback"}</>}
            </Button>
            {!complete && employee && <span className="ai-footnote"><Info size={13} aria-hidden="true" /> Score all three areas first. The copilot checks your notes against them.</span>}

            {ai.status === "loading" && (
              <div style={{ display: "grid", gap: 8 }} aria-hidden="true">
                <div className="skeleton" style={{ width: "90%" }} />
                <div className="skeleton" style={{ width: "75%" }} />
                <div className="skeleton" style={{ width: "82%" }} />
              </div>
            )}
            {ai.status === "error" && <p className="alert alert-warn" role="alert" style={{ margin: 0, fontSize: 13.5 }}><AlertTriangle size={16} aria-hidden="true" />{ai.message}</p>}

            {ai.status === "done" && (
              <div style={{ display: "grid", gap: 14 }} aria-live="polite">
                {ai.draft.consistency_flags.length > 0 ? (
                  <div className="ai-section">
                    <h4><AlertTriangle size={13} aria-hidden="true" /> Check before saving</h4>
                    {ai.draft.consistency_flags.map((flag) => (
                      <div className="flag" key={flag.message}>
                        <strong>{DIMENSION_NAMES[flag.dimension]}</strong>
                        {flag.message}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="alert alert-success" style={{ margin: 0, fontSize: 13.5 }}><ShieldCheck size={16} aria-hidden="true" />Your notes and scores agree.</p>
                )}
                {ai.draft.strengths.length > 0 && (
                  <div className="ai-section good"><h4><CircleCheck size={13} aria-hidden="true" /> Strengths</h4><ul>{ai.draft.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div>
                )}
                {ai.draft.improvement_areas.length > 0 && (
                  <div className="ai-section improve"><h4><Target size={13} aria-hidden="true" /> To improve</h4><ul>{ai.draft.improvement_areas.map((s) => <li key={s}>{s}</li>)}</ul></div>
                )}
                {ai.draft.action_plan.length > 0 && (
                  <div className="ai-section plan"><h4><ClipboardList size={13} aria-hidden="true" /> Next-month plan</h4><ul>{ai.draft.action_plan.map((s) => <li key={s}>{s}</li>)}</ul></div>
                )}
                <div className="ai-section">
                  <h4>Draft</h4>
                  <div className="draft-preview">{ai.draft.draft_comment}</div>
                </div>
                {confirmReplace && <p className="alert alert-info" style={{ margin: 0, fontSize: 13.5 }}><Info size={16} aria-hidden="true" />This replaces what you have written. Click again to confirm.</p>}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Button type="button" size="sm" onClick={() => applyDraft(ai.draft.draft_comment)}>
                    {confirmReplace ? "Yes, replace my text" : "Use this draft"}
                  </Button>
                  {ai.draft.action_plan.length > 0 && (
                    <Button type="button" size="sm" variant="secondary" onClick={() => appendPlan(ai.draft.action_plan)}>Add plan only</Button>
                  )}
                  <Button type="button" size="sm" variant="ghost" onClick={() => { setAi({ status: "idle" }); setConfirmReplace(false); }}>
                    <RotateCcw size={14} aria-hidden="true" /> Discard
                  </Button>
                </div>
              </div>
            )}

            <span className="ai-footnote">
              <ShieldCheck size={13} aria-hidden="true" style={{ flex: "0 0 auto", marginTop: 2 }} />
              Sends only role, scores, up to six months of past scores and your notes. Never names, emails or earlier comments. Nothing is saved until you submit.
            </span>
          </div>
        </section>
      </aside>
    </form>
  );
}
