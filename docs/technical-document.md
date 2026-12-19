# Crystal People: Technical Document

**What it is.** A monthly performance check-in tool for a 20-person cold-chain warehouse team across two sites (Dhulagarh, Kolkata and Khurda, Bhubaneswar). Managers score Output Quality, Attendance and Teamwork from 1 to 5 and write feedback; employees see their own history as a timeline. Stack: Next.js 16 (App Router, TypeScript), Supabase (Auth, Postgres, Storage), Google Gemini free tier, deployed on Vercel.

**Data model.** `profiles` (role, job title, department, site), `team_members` (manager → employee), and `performance_reviews`: **one row per employee per month** holding the three scores, the comment, the employee, the manager and `created_at`/`updated_at` timestamps. Postgres enforces the rules, not just the UI: `CHECK` 1–5 integer scores, non-blank comments up to 2,000 characters, `UNIQUE(employee_id, review_month)`, a composite foreign key that only allows reviews inside an assigned manager–employee pair, a generated `overall_score`, and a trigger that bumps `revision` on every edit.

**Access control.** Row Level Security is enabled on every table. Employees can select only their own reviews; managers can read and write only for their own team; nobody can change a review's owner, manager or month (column-level grants). Route handlers repeat the checks (signed-in user, role, team membership, same-origin, body size) and validate input with Zod. Avatars live in a private bucket with per-user folder policies and magic-byte file checks.

**Request flow.** Pages are React Server Components that query Supabase with the user's own session, so RLS applies automatically. Writes go through `POST /api/reviews` and `PATCH /api/reviews/:id`. PATCH sends the `revision` it was opened with, so two people editing at once get a clear conflict instead of a silent overwrite. Changing the person or month in the form reloads it server-side, so an existing review always opens in edit mode rather than failing as a duplicate.

**AI (Gemini, server-only).**
1. *Review Copilot* (`/api/ai/feedback`, manager only): it takes the scores, the manager's shorthand notes, the role and up to six months of past scores. It returns a draft, strengths, improvement areas, a next-month plan, and **consistency flags** where the notes contradict the scores.
2. *Explain my feedback* (`/api/ai/explain`, the review's employee or manager): it rewrites a saved review in plain English, Hindi or Bengali, with what's going well and what to focus on next.

Both use JSON mode, a 20-second timeout, Zod-validated output with length caps, prompts that treat user text as untrusted data, and a Postgres-backed quota of 30 requests per user per hour. No names, emails, IDs or earlier comments are sent to the model. AI output is never saved automatically: the manager chooses what to submit, and explanations are labelled as non-official.

**Deliberately not AI.** *Team pulse* (two months of low attendance, a score drop of 0.67 or more, consistent high performance) is plain TypeScript over the scores, so it is exact, explainable, testable and free. The team trend chart excludes an unfinished cycle so a partial month doesn't distort the average.

**Login.** Supabase Auth with email and password and no public sign-up. For evaluators, a one-click demo sign-in runs as a server action using server-only passwords for fictional accounts (`DEMO_MODE`). Managers add people from **Add team member**: a server action checks the manager role and a Postgres rate limit (10 per hour), creates the login with the Supabase admin API without sending email, adds the profile (role fixed to employee) and the team link, and undoes the login if either step fails. It returns a one-time link to share on WhatsApp. The link opens a page with a button, so chat link previews can't use it up; the button verifies the token, then the person sets their own password. The service-role key is read only by server code.

**Quality.** ESLint, strict TypeScript, Vitest unit tests (score maths, validation, AI schema bounds, pulse rules, trend aggregation), Playwright smoke test, and a production build. Accessibility: labelled controls, visible focus, ARIA live regions for async results, score meaning never carried by colour alone, and a table view for every chart.

**Trade-offs.** Scores are equal-weighted; a real rollout would agree weights with operations. Reviews are visible to the employee as soon as they are saved; a draft/publish step would help. Demo login is convenient but must be turned off for real data.
