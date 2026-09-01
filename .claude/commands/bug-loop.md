Run one cycle of the bug-hunting loop: find → adversarially verify → fix confirmed bugs and commit → report uncertain findings for user review.

## Stack & Architecture

- **Product:** Edoko Foods catering — public storefront (browse menu, submit catering event orders) + admin panel.
- **Monorepo:** pnpm + Turborepo. `apps/api` (NestJS 11 + Prisma 6 + PostgreSQL), `apps/web` (Vite + React 19, public storefront), `apps/admin` (Vite + React 19, superadmin SPA), `packages/ui` (`@repo/ui` shared shadcn-style components).
- **Validation:** class-validator DTOs on the API; plain React state on the frontends.
- **Path alias:** `@/*` → `./src/*` inside each app.
- **Architecture:** NestJS domain modules in `apps/api/src/<module>/` (auth, admin, menu, orders, notifications, email, health, common, database). `JwtAuthGuard` + `ThrottlerGuard` are global; public endpoints are marked `@PublicRoute()`, admin-only endpoints use `@UseGuards(AdminGuard)`.
- **Critical paths requiring tests:** auth/refresh tokens, AdminGuard coverage, order creation & price recomputation, notification cron, public-endpoint throttling.
- **Typecheck command:** `pnpm typecheck` (runs `turbo typecheck` across all apps)

---

## Step 1 — Branch Setup

Check the current branch. If `dev-local` does not exist, create it from the current HEAD. Check it out. Never commit to `main` under any circumstances — abort the cycle and report if it is currently checked out.

```bash
git branch --list dev-local
git checkout dev-local 2>/dev/null || git checkout -b dev-local
```

---

## Step 2 — Targeted Bug Scans

If `$ARGUMENTS` is provided, scope all scans to that path. Otherwise scan `apps/api/src`, `apps/web/src`, `apps/admin/src`, and `packages/ui/src` (referred to below as `$SCAN_PATH`).

Run the following grep scans in parallel. Collect all matches as candidate findings.

### 2a. TypeScript & Logic Errors
```bash
# Non-null assertions
grep -rn '!\.\|!;\|!)' --include="*.ts" --include="*.tsx" $SCAN_PATH | grep -v "spec\|test"

# Type casts that bypass safety
grep -rn " as any\| as unknown" --include="*.ts" --include="*.tsx" $SCAN_PATH

# Floating promises (async service calls without await or .catch)
grep -rn "Service\.\|this\.prisma\." --include="*.ts" apps/api/src | grep -v "await\|return\|=\|\.catch"

# Equality bugs: == instead of ===
grep -rn "[^!<>=]==[^=]" --include="*.ts" --include="*.tsx" $SCAN_PATH
```

### 2b. React Patterns (apps/web/src, apps/admin/src, packages/ui/src)
```bash
# Hook dependency issues and state updates during render
grep -rn "useEffect\|useCallback\|useMemo" --include="*.tsx" -A3 $SCAN_PATH

# navigate()/setState called during render (not inside an effect or handler)
grep -rn "navigate(" --include="*.tsx" -B3 $SCAN_PATH | grep -v "onClick\|onSubmit\|useEffect\|=>"

# Direct mutation of state arrays
grep -rn "\.push(\|\.splice(\|\.sort(\|\.reverse(" --include="*.tsx" $SCAN_PATH

# Keys missing or using array index in lists
grep -rn "\.map((.*, *i\(ndex\)\?) *=>" --include="*.tsx" $SCAN_PATH
```

### 2c. API Security (apps/api/src)
```bash
# Controller routes with neither @PublicRoute nor an explicit guard — verify each is intentionally covered by the global JwtAuthGuard
grep -rn "@Get\|@Post\|@Patch\|@Put\|@Delete" --include="*.controller.ts" -B3 apps/api/src | grep -v "PublicRoute\|UseGuards\|Throttle"

# Public endpoints missing a stricter @Throttle override
grep -rln "@PublicRoute" --include="*.controller.ts" apps/api/src | xargs grep -L "@Throttle"

# @Query/@Param values forwarded without DTO or enum validation
grep -rn "@Query(\|@Param(" --include="*.controller.ts" apps/api/src

# Sensitive values in logs
grep -rn "log\.\(log\|warn\|error\).*\(password\|token\|secret\|email\)" --include="*.ts" apps/api/src
```

### 2d. Database & Data Integrity (apps/api/src)
```bash
# Prisma writes without error handling or transactions for multi-step mutations
grep -rn "prisma\.\$transaction\|\.deleteMany(\|\.updateMany(\|\.delete(" --include="*.ts" apps/api/src

# Raw SQL (must be parameterized or absent)
grep -rn "\$queryRaw\|\$executeRaw" --include="*.ts" apps/api/src

# Date/timezone-sensitive queries (eventDate comparisons are a known bug source)
grep -rn "new Date()\|eventDate" --include="*.ts" apps/api/src

# Money arithmetic on floats (price/totalAmount/subtotal are Float columns)
grep -rn "price\|totalAmount\|subtotal" --include="*.ts" apps/api/src | grep "[-+*/]"
```

### 2e. Module Boundary Violations
```bash
# API modules importing another module's internals (services should come via module imports, not deep paths)
grep -rn "from '\.\./\.\./" --include="*.ts" apps/api/src

# Frontends importing another app's files or packages/ui internals directly
grep -rn "from '\.\./\.\./\.\./" --include="*.tsx" --include="*.ts" apps/web/src apps/admin/src
```

---

## Step 3 — Adversarial Verification

Select the **5 most promising findings** ranked by potential severity (security > data integrity > logic error > type safety > pattern violation).

For each candidate:

1. Read **at minimum 20 lines of context** around the finding — the full function, its callers, and any colocated test files.
2. Check whether a test already covers and intentionally validates the behaviour.
3. Check whether the pattern is a false positive caused by grep limitations (e.g. the dangerous call is inside a try/catch already visible in wider context).
4. Consider the blast radius: is this reachable from an unauthenticated request? Does it affect multiple callers?
5. Assign a verdict:
   - **CONFIRMED** — a real bug with a clear, reproducible failure scenario.
   - **NEEDS CONFIRMATION** — genuinely suspicious but requires human judgement (ambiguous intent, missing domain context, or uncertain caller impact).
   - **FALSE POSITIVE** — explicable and safe given full context.

Do not fix anything with a NEEDS CONFIRMATION or FALSE POSITIVE verdict.

---

## Step 4 — Fix CONFIRMED Bugs

For each CONFIRMED bug, in order of severity:

1. Apply the **minimal, scoped edit** that resolves the specific failure. No style cleanup, renaming, dead-code removal, or unrelated refactors in the same edit.
2. Do not use `@ts-ignore` or `@ts-expect-error` as a fix.
3. Run `pnpm typecheck` immediately after the edit. If it fails, revert the change and move the finding to NEEDS CONFIRMATION.
4. Stage only the specific files changed using `git add <file1> <file2>` — never `git add -A` or `git add .`.
5. Commit with a conventional commit message:
   - Format: `fix(<scope>): <imperative description>`
   - `<scope>` is the module or file area (e.g. `auth`, `api/orders`, `modules/billing`)
   - No emoji, no AI attribution, no agent/model references, no `Co-Authored-By` trailers.
   - Example: `fix(api/users): validate request body before database write`
6. One commit per fix. Never batch multiple bug fixes into one commit.

---

## Step 5 — Append NEEDS CONFIRMATION Items

For every NEEDS CONFIRMATION finding, append it to `.claude/bug-confirmations.md`.

- If the file does not exist, create it with this header:
  ```markdown
  # Bug Confirmations Needed
  
  Items in this file require human review before a fix is applied.
  Each entry includes the finding, why it could not be auto-confirmed, and suggested next steps.
  ```
- If the file already exists, **append only** — never overwrite existing content.
- Add a dated heading using today's date from the `currentDate` environment variable, formatted as `## YYYY-MM-DD`. If a heading for today already exists, append under it without adding a duplicate heading.
- For each item use this structure:

  ```markdown
  ### <File>:<line> — <brief title>
  
  **Finding:** <what the grep caught>
  
  **Context:** <what the surrounding code shows>
  
  **Why unconfirmed:** <what domain knowledge or caller context is missing>
  
  **Suggested next step:** <what the human reviewer should check>
  ```

---

## Step 6 — Cycle Report

Output a concise summary in chat using this exact structure:

```
## /bug-loop Cycle Report

**Scan scope:** src/ (or $ARGUMENTS if provided)
**Branch:** dev-local

### Fixed & Committed (<N>)
- fix(<scope>): <commit message> — <file>:<line>
  ...

### Needs Confirmation (<N>) → appended to .claude/bug-confirmations.md
- <File>:<line> — <brief title>
  ...

### False Positives Skipped (<N>)
- <File>:<line> — <reason in one line>
  ...
```

If zero bugs were confirmed and fixed, say so explicitly. Do not pad the report.

---

## Ground Rules (always enforced)

- Never fix what is uncertain — report it instead.
- Fix only real bugs: logic errors, broken invariants, security issues, incorrect behavior.
- No style cleanup, renaming, or unrelated refactors in a fix commit.
- One commit per fix, atomic, staged with `git add <specific files>` only.
- No `@ts-ignore` or `@ts-expect-error` as a fix strategy.
- Never commit to `main`. Abort and warn if it is checked out.
- Conventional commits only. No emoji, no AI attribution, no trailers.
- Use the `currentDate` environment variable for all dated headings.
