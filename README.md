# Crystal People

**Monthly performance check-ins for Crystal Group's cold-chain warehouse teams.**

A manager scores each team member monthly on Output Quality, Attendance and Teamwork (1–5) and writes feedback. Each employee sees their own history as a timeline. AI is used in two places where it does real work: turning a manager's rough shift notes into fair, specific feedback (and catching notes that contradict the scores), and explaining feedback to floor staff in **English, हिंदी or বাংলা**.

> **Live demo:** https://crystal-people-rust.vercel.app · Click **Continue as Manager** or **Continue as Employee**. No password needed. All people and data are fictional.

---

## What to try (3 minutes)

**As the manager (Ritwik, Site Operations, Dhulagarh):**
1. **Overview** shows cycle progress, the team trend, and **Team pulse**: who to talk to first (attendance low two months running, score drops, consistent high performers).
2. Click **Continue reviews**, score all three areas, and type rough notes such as `3 late arrivals, zero pick errors` while giving Attendance a **4**.
3. Click **Draft feedback**. The copilot flags that the notes contradict the attendance score, then drafts feedback with strengths, improvement areas and a next-month plan. Use it, edit it, or discard it. Nothing is saved until you submit.
4. Open **Team → Add team member** to create an account for a new joiner and get a one-time set-up link to send on WhatsApp.

**As the employee (Priya, Inventory Controller):**
1. See the latest score, change since last month, and the manager's feedback.
2. Click **বাংলা** or **हिंदी** for a plain-language explanation and next-month focus.
3. Open **My timeline** for every past review.

## Why it is built this way

Crystal runs temperature-controlled warehouses (frozen −18 °C, chilled +4 °C, ambient) with floor teams of forklift operators, inventory controllers, dispatch and QA staff. Those users shaped three decisions:

| Problem | Decision |
| --- | --- |
| Managers on the floor don't have time to write polished reviews, and rushed reviews are often inconsistent with the scores. | **Review Copilot:** shorthand notes become structured feedback, plus a **consistency check** between notes and scores. |
| Many floor staff are more comfortable in Hindi or Bengali than in formal English. | **Explain my feedback** in English, Hindi or Bengali, on demand, without changing the official record. |
| "Who needs attention?" is arithmetic, not language. | **Team pulse** is rule-based, not AI: exact, explainable and free. AI is used only where language matters. |

## Features

- **One-click demo access** for evaluators (server action; passwords never reach the browser), plus normal email/password sign-in with Supabase Auth.
- **Add team member:** the manager creates the account and shares a one-time set-up link (WhatsApp button or copy). No email is needed and the person picks their own password. Link previews can't use up the link, links expire after an hour, re-adding someone who hasn't joined yet issues a fresh link, and invites are limited to 10 per manager per hour.
- **Remove and restore team members:** remove one person with the red bin button, or tick several (or Select all) and use **Remove selected**. A confirmation shows who is affected, and an **Undo** appears afterwards. Removed people leave the team list and totals, can't sign in, and keep every past review; the **Removed** tab restores them in one click. The two demo sign-in accounts are locked so the shared demo always works.
- **Manager:** cycle progress ring, KPIs, team trend chart, rule-based team pulse, searchable roster filtered by site, department and status, 3-step review form with live overall score and history, edit with optimistic concurrency (revision check), and a "Next pending person" flow.
- **Employee:** latest-result hero, per-area bars with deltas, trend chart, full timeline, and an AI explainer in three languages.
- **Supabase:** one row per employee per month (`performance_reviews`) with score, comment, employee and timestamps; private avatar storage.
- Responsive down to 360 px (bottom navigation on mobile), keyboard accessible, no meaning conveyed by colour alone, and every chart has a "view as table" fallback.

## Architecture

```
Next.js 16 App Router (TypeScript)
├─ Server Components  → read via Supabase (RLS-scoped to the signed-in user)
├─ Route handlers     → /api/reviews (POST, PATCH), /api/ai/feedback, /api/ai/explain, /api/profile/avatar
├─ Server actions     → demo sign-in, add team member, accept invite, remove/restore members
└─ proxy.ts           → refreshes the auth session cookie

Supabase
├─ Auth (email/password, no public sign-up)
├─ Postgres: profiles · team_members · performance_reviews · ai_insights
│   ├─ CHECK 1–5 scores, non-blank comment, UNIQUE(employee, month)
│   ├─ generated overall_score, revision bump trigger
│   └─ Row Level Security on every table
└─ Storage: private avatars bucket with per-user policies

Gemini (free tier), server-only, JSON mode, Zod-validated, 20 s timeout, 30 req/hour/user quota in Postgres
```

**Security is enforced in the database, not just the UI.** An employee querying Supabase directly with their own token still sees only their own reviews; a manager can write only for their own team. Score bounds, uniqueness per month and ownership are Postgres constraints.

## Run locally

Requires Node 22+ and a Supabase project.

```powershell
npm ci
Copy-Item .env.example .env.local   # then fill in the values
```

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase project |
| `NEXT_PUBLIC_APP_URL` | Origin used for same-origin checks on write routes |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Free Gemini key from Google AI Studio. Optional: without it, manual feedback still works. |
| `DEMO_MODE`, `DEMO_MANAGER_PASSWORD`, `DEMO_EMPLOYEE_PASSWORD` | One-click demo login (server-only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Seed script, and **Add team member** (creates logins). Server-only: never prefix it with `NEXT_PUBLIC_`. Without it, invites are switched off and everything else works. |

Apply the migrations in `supabase/migrations/` in order (`001` → `008`), using the SQL editor or `npx supabase db push`. Then:

```powershell
npm run seed:demo   # 1 manager, 20 fictional staff across 2 sites, 6 months of history
npm run dev
```

## Quality checks

```powershell
npm run lint; npm run typecheck; npm test; npm run build
```

Unit tests cover score maths, validation (including spoofed fields and AI output bounds), team-pulse rules and trend aggregation.

## Deploy (Vercel)

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL` (the Vercel URL), `GEMINI_API_KEY`, `GEMINI_MODEL`, `DEMO_MODE=true`, the two demo passwords and `SUPABASE_SERVICE_ROLE_KEY` (for invites; it is only read by server code). In Supabase Auth, set the Site URL to the Vercel URL and disable public sign-ups.

## Documents

- [One-page technical document](docs/technical-document.md)
- [Why AI is used this way, and what's next](docs/ai-implementation.md)
