# Why I used AI this way, and what I'd improve

## The choice

I asked where language is the actual bottleneck in a monthly check-in for a cold-chain floor team. I found two places.

**1. The manager writing the review.** A site manager running shifts across frozen and chilled zones doesn't have time to write twenty thoughtful reviews, so reviews end up short, generic, or out of step with the scores. The **Review Copilot** starts from what the manager actually saw ("3 late arrivals, zero pick errors, helped at the dock during peak") and turns it into specific, kind, actionable feedback with a measurable next step. Its most useful output is the **consistency check**: if the notes describe repeated late arrivals but Attendance is scored 4/5, it says so before the review is saved. That makes reviews fairer, not just faster, and it is something a template cannot do.

**2. The employee reading it.** Many warehouse associates are more comfortable in Bengali or Hindi than in formal English. A score of "2/5" with a paragraph of management English isn't feedback they can act on. **Explain my feedback** gives a short, plain-language summary, what's going well, and what to focus on next month, in English, हिंदी or বাংলা. It explains the manager's words; it never adds judgements or changes scores, and the original stays the official record.

**Where I chose *not* to use AI.** Spotting who needs attention (attendance low two months running, a sharp score drop, consistent top performers) is arithmetic. Doing it with rules makes it exact, explainable, testable and free, so Team pulse is plain code. I'd rather use AI in two places where it clearly earns its keep than in ten places as decoration.

## Guardrails

- Server-only Gemini calls in JSON mode, with Zod-validated output, length caps and a 20-second timeout.
- Data minimisation: the model gets the role, scores, past scores and the manager's notes, never names, emails, IDs or earlier comments.
- Notes and comments are passed as untrusted data; the prompts forbid invented incidents, personal inferences and employment decisions.
- A human stays in control. Nothing AI-generated is saved without the manager choosing it, and replacing typed text needs a second click.
- A Postgres-backed quota (30 requests per user per hour). If AI is unavailable, the manual flow still works fully.

## With more time

1. **Measure it.** Track how often drafts are used, edited or discarded, and how often consistency flags lead to a changed score. Keep what helps and cut what doesn't.
2. **Evaluate fairness.** Build a synthetic test set (sparse history, conflicting notes, identical scores with different names) to check that tone and recommendations don't drift.
3. **Ground it in real data.** Feed attendance from the biometric or shift system and pick accuracy from the WMS, so notes start from facts rather than memory.
4. **Voice notes in Bengali or Hindi** for managers on the floor, transcribed into the copilot.
5. **Monthly team digest:** a two-paragraph summary of team trends for the founders, built from the rule-based signals.
6. **Draft → publish workflow** and acknowledgement by the employee, plus WhatsApp delivery of the explained feedback, since that is where floor teams already are.
