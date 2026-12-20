"use client";

import { useState } from "react";
import { CircleCheck, Languages, LoaderCircle, Sparkles, Target } from "lucide-react";
import { LANGUAGES, type Language } from "@/lib/languages";
import type { Explanation } from "@/lib/validation";

type State = { status: "idle" } | { status: "loading"; language: Language } | { status: "done"; language: Language; data: Explanation } | { status: "error"; message: string };

/**
 * Plain-language explanation of one review, in English, Hindi or Bengali.
 * Results are cached per language for the session so switching back is instant and free.
 */
export function FeedbackExplainer({ reviewId, defaultOpen = false, hint }: { reviewId: string; defaultOpen?: boolean; hint?: string }) {
  const [state, setState] = useState<State>({ status: "idle" });
  const [cache, setCache] = useState<Partial<Record<Language, Explanation>>>({});
  const active = state.status === "done" || state.status === "loading" ? state.language : null;

  async function explain(language: Language) {
    const cached = cache[language];
    if (cached) return setState({ status: "done", language, data: cached });
    setState({ status: "loading", language });
    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review_id: reviewId, language }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not prepare an explanation.");
      setCache((current) => ({ ...current, [language]: json.data }));
      setState({ status: "done", language, data: json.data });
    } catch (error) {
      setState({ status: "error", message: error instanceof Error ? error.message : "Could not prepare an explanation." });
    }
  }

  return (
    <section className="explainer" aria-label="Explain this feedback">
      <div className="explainer-bar">
        <span className="explainer-title">
          <span className="ai-badge"><Languages size={16} aria-hidden="true" /></span>
          <span className="explainer-text">
            {defaultOpen ? "Explain my feedback simply" : <span>Explain<span className="explainer-long"> this feedback</span></span>}
            {hint && <small>{hint}</small>}
          </span>
        </span>
        <span className="lang-group" role="group" aria-label="Choose a language">
          {(Object.keys(LANGUAGES) as Language[]).map((code) => (
            <button
              key={code}
              type="button"
              className="lang-btn"
              aria-pressed={active === code}
              disabled={state.status === "loading"}
              onClick={() => explain(code)}
              lang={code}
            >
              {state.status === "loading" && state.language === code && <LoaderCircle size={14} className="spin" aria-hidden="true" />}
              {LANGUAGES[code]}
            </button>
          ))}
        </span>
      </div>

      {state.status === "loading" && (
        <div className="explainer-body" aria-live="polite">
          <span className="visually-hidden">Preparing explanation…</span>
          <div className="skeleton" style={{ width: "92%" }} />
          <div className="skeleton" style={{ width: "78%" }} />
          <div className="skeleton" style={{ width: "60%" }} />
        </div>
      )}

      {state.status === "error" && (
        <div className="explainer-body">
          <p className="alert alert-warn" role="alert" style={{ fontSize: 14 }}>{state.message}</p>
        </div>
      )}

      {state.status === "done" && (
        <div className="explainer-body" lang={state.language} aria-live="polite">
          <p>{state.data.summary}</p>
          <div className="explainer-cols">
            {state.data.doing_well.length > 0 && (
              <div className="ai-section good">
                <h4><CircleCheck size={14} aria-hidden="true" /> {state.language === "hi" ? "अच्छा चल रहा है" : state.language === "bn" ? "ভালো হচ্ছে" : "Going well"}</h4>
                <ul>{state.data.doing_well.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            )}
            <div className="ai-section plan">
              <h4><Target size={14} aria-hidden="true" /> {state.language === "hi" ? "अगले महीने ध्यान दें" : state.language === "bn" ? "আগামী মাসে মনোযোগ দিন" : "Focus next month"}</h4>
              <ul>{state.data.focus_next_month.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          </div>
          <span className="ai-footnote" lang="en">
            <Sparkles size={13} aria-hidden="true" /> AI explanation of your manager&apos;s words. Your scores and the original feedback above are the official record.
          </span>
        </div>
      )}
    </section>
  );
}
