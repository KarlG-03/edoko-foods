Run one cycle of the feature-discovery loop: research the codebase and product → identify high-value feature ideas and improvements → plan the most promising ones → record them as a prioritized backlog for user review. This command **does not write application code** — it produces research and plans only.

## Stack & Architecture

- **Product:** Edoko Foods catering — public storefront (browse menu, submit catering event orders) + admin panel. Feature ideas should serve a catering business: event scheduling, quotes, headcount/per-pax pricing, deposits, customer records, kitchen operations.
- **Monorepo:** pnpm + Turborepo. `apps/api` (NestJS 11 + Prisma 6 + PostgreSQL), `apps/web` (Vite + React 19, public storefront), `apps/admin` (Vite + React 19, superadmin SPA), `packages/ui` (`@repo/ui` shared shadcn-style components).
- **Validation:** class-validator DTOs on the API; plain React state on the frontends.
- **Path alias:** `@/*` → `./src/*` inside each app.
- **Architecture:** NestJS domain modules in `apps/api/src/<module>/` (auth, admin, menu, orders, notifications, email, health, common, database). `JwtAuthGuard` + `ThrottlerGuard` are global; public endpoints are marked `@PublicRoute()`, admin-only endpoints use `@UseGuards(AdminGuard)`.
- **Critical paths:** auth/refresh tokens, AdminGuard coverage, order creation & pricing, notification cron, public-endpoint throttling.
- **Typecheck command:** `pnpm typecheck`

---

## Step 1 — Scope the Cycle

If `$ARGUMENTS` is provided, treat it as the focus area for this cycle. It may be:
- A module name (e.g. `billing`) → scope research to `src/modules/billing/` and related routes.
- A theme (e.g. `onboarding`, `performance`, `accessibility`) → scope ideas to that theme.
- Empty → run a broad, whole-application scan.

State the resolved scope at the start of the report.

---

## Step 2 — Research

Build an accurate picture of what exists today before proposing anything new. Run these in parallel.

### 2a. Map the API modules
```bash
ls apps/api/src/
# Endpoints each module exposes
grep -rn "@Get\|@Post\|@Patch\|@Put\|@Delete" --include="*.controller.ts" apps/api/src
```
Read each in-scope module's controller and service to understand current capabilities. Do not propose features a module already provides.

### 2b. Map the product surface
```bash
# Existing pages / routes on both frontends
grep -n "Route\|element=" apps/web/src/App.tsx apps/admin/src/App.tsx

# Data model — what exists and what is underused
cat apps/api/prisma/schema.prisma
```

### 2c. Mine signals for gaps and demand
```bash
# Explicit gaps already flagged in code
grep -rn "TODO\|FIXME\|HACK\|@deprecated\|coming soon\|not implemented" --include="*.ts" --include="*.tsx" apps packages/ui/src

# Stubbed or disabled UI
grep -rn "comingSoon\|WIP" --include="*.tsx" apps/web/src apps/admin/src

# Fields captured but never used in logic (feature opportunities, e.g. guestCount)
grep -rn "guestCount\|specialRequests\|reminderHoursBefore" --include="*.ts" apps/api/src
```

### 2d. Review product context
- Read `README.md`, any `docs/` files, `.claude/bug-confirmations.md`, and `.claude/feature-backlog.md` if present.
- The product serves the Edoko Foods catering business: prioritize event booking flow, quotes/pricing, customer communication, and kitchen/admin operations over generic restaurant features.

---

## Step 3 — Generate Feature Ideas

From the research, produce a candidate list of **new features and improvements**. Each idea must fall into one of these categories:

- **New capability** — functionality the product does not have yet.
- **Enhancement** — meaningfully improves an existing feature.
- **UX improvement** — reduces friction, clarifies flows, improves accessibility.
- **Performance / scalability** — faster, cheaper, or more robust under load.
- **Developer experience** — improves maintainability without changing user-facing behavior.

Each idea must be:
- **Grounded** — tied to something observed in the research (cite the file/module/signal).
- **Net-new value** — not already implemented, and not a bug fix (bugs belong to `/bug-loop`).
- **Aligned** — consistent with the modulith architecture and existing stack. No new frameworks unless clearly justified.

Generate as many grounded candidates as the research supports, then move to scoring.

---

## Step 4 — Score & Prioritize

Score each candidate on two axes (1–5 each):

- **Impact** — user/business value if shipped.
- **Effort** — implementation cost (1 = trivial, 5 = large multi-week).

Compute a simple priority signal: **high-impact, low-effort first**. Group into:
- **P0 — Quick Wins:** Impact ≥ 4, Effort ≤ 2
- **P1 — Major Bets:** Impact ≥ 4, Effort ≥ 3
- **P2 — Nice to Have:** Impact ≤ 3
- **P3 — Deferred:** low impact or high effort with unclear payoff

---

## Step 5 — Plan the Top Candidates

Select the **3 highest-priority candidates** (favoring P0, then P1). For each, write an implementation plan covering:

1. **Problem / opportunity** — what gap it closes, with the supporting research signal cited.
2. **Proposed solution** — concise description of the feature.
3. **Affected modules & routes** — which `apps/api/src/<module>/` domains, API endpoints, and web/admin pages are touched.
4. **Data model changes** — new/changed Prisma models (with migration) and class-validator DTOs, if any.
5. **Critical-path flag** — note explicitly if it touches auth/refresh tokens, AdminGuard coverage, order pricing, the notification cron, or public-endpoint throttling (these require tests).
6. **Rollout considerations** — migrations, feature flags, backward compatibility.
7. **Effort estimate** — S / M / L with a one-line rationale.

These are plans only. Do not implement code in this cycle.

---

## Step 6 — Record the Backlog

Append results to `.claude/feature-backlog.md`.

- If the file does not exist, create it with this header:
  ```markdown
  # Feature Backlog

  Researched feature ideas and improvement proposals awaiting prioritization and approval.
  Generated by /feature-loop. Plans only — no code is written by this command.
  ```
- If the file already exists, **append only** — never overwrite existing content.
- Add a dated heading using today's date from the `currentDate` environment variable, formatted as `## YYYY-MM-DD`. If a heading for today already exists, append under it.
- Record the full prioritized candidate list (Step 4) as a table, then the detailed plans (Step 5) for the top 3.

  ```markdown
  ### Candidate List

  | # | Idea | Category | Impact | Effort | Priority |
  |---|------|----------|--------|--------|----------|
  | 1 | ... | ... | 5 | 2 | P0 |

  ### Plans

  #### <Title> (P0)
  - **Problem/opportunity:** ...
  - **Proposed solution:** ...
  - **Affected modules & routes:** ...
  - **Data model changes:** ...
  - **Critical-path flag:** ...
  - **Rollout considerations:** ...
  - **Effort:** M — ...
  ```

---

## Step 7 — Cycle Report

Output a concise summary in chat using this exact structure:

```
## /feature-loop Cycle Report

**Scope:** <resolved scope from Step 1>

### Quick Wins — P0 (<N>)
- <Idea> — Impact <x>/Effort <y> — <one-line value>

### Major Bets — P1 (<N>)
- <Idea> — Impact <x>/Effort <y> — <one-line value>

### Planned This Cycle (top 3) → appended to .claude/feature-backlog.md
- <Title> — <S/M/L> — <one-line summary>

### Also Considered (P2/P3) (<N>)
- <Idea> — <one-line reason it was deferred>
```

If the research surfaced no grounded new ideas in scope, say so explicitly rather than inventing speculative features.

---

## Ground Rules (always enforced)

- Research and plan only — this command never writes application code or commits.
- Every idea must be grounded in an observed signal (cite the file, module, or marker). No speculative features pulled from thin air.
- Do not propose features that already exist — verify against module barrels first.
- Bugs are out of scope — route those to `/bug-loop`.
- Respect the architecture: NestJS domain modules, no cross-module internal coupling, no new frameworks without clear justification.
- Flag any idea touching a critical path (auth, AdminGuard, order pricing, notification cron, throttling) as test-required.
- Append to `.claude/feature-backlog.md`; never overwrite existing content.
- Use the `currentDate` environment variable for all dated headings.
