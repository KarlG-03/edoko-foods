# Bug Confirmations Needed

Items in this file require human review before a fix is applied.
Each entry includes the finding, why it could not be auto-confirmed, and suggested next steps.

## 2026-06-30

### apps/api/src/notifications/notifications.service.ts:116 — Reminders ignore per-admin `reminderHoursBefore`

**Finding:** `checkUpcomingEvents` computes a single `maxHours` (the max of all admins' `reminderHoursBefore`) and then sends a reminder for every upcoming order inside that window to every admin whose email is enabled.

**Context:** The window is derived once from `Math.max(...reminderHoursBefore, 24)`. An admin who configured a 12h reminder will receive reminders for events that are still ~24h+ away because the per-admin threshold is never applied when deciding who to notify.

**Why unconfirmed:** Intent is ambiguous — the per-admin `reminderHoursBefore` field exists in the schema and settings UI, implying it should gate notifications per admin, but the current "max window, notify everyone" behaviour may be a deliberate simplification.

**Suggested next step:** Confirm with product whether `reminderHoursBefore` is meant to be enforced per-admin. If so, filter the email recipients (and possibly the in-app notification) by each admin's own threshold instead of the shared `maxHours`.

### apps/api/src/auth/jwt-auth.guard.ts:34 — API key path leaves `req.user` unpopulated

**Finding:** When `process.env.API_KEY` is set and the `x-api-key` header matches, `canActivate` returns `true` without running the JWT strategy, so `req.user` is never populated.

**Context:** Routes that read `req.user` downstream — e.g. `notifications.controller.ts:43/51` (`req.user!.userId`) — would dereference `undefined` and throw a 500 if reached via the API-key path. Admin-guarded routes are protected (AdminGuard rejects when `req.user?.userId` is missing), but any route relying on the global JwtAuthGuard alone plus `req.user` would fault.

**Why unconfirmed:** Reachability depends on whether `API_KEY` is actually set in any environment and whether any `req.user`-reading route is exposed without AdminGuard. The header comment calls this a "legacy" path, suggesting it may be unused.

**Suggested next step:** Confirm whether `API_KEY` is still configured anywhere. If retained, either populate a synthetic service principal on `req.user` for the API-key path or restrict that path to routes that never read `req.user`.

### apps/api/src/orders/orders.controller.ts:30 — Unvalidated `status` query param forwarded to Prisma

**Finding:** `findAll(@Query('status') status?: OrderStatus, ...)` forwards the raw query string straight into `prisma.order.findMany({ where: { status } })` with no enum validation.

**Context:** A request like `GET /api/orders?status=BOGUS` reaches Prisma, which rejects the unknown enum value with an internal error surfaced as a 500 rather than a 400.

**Why unconfirmed:** This is a robustness/UX issue rather than a security or data-integrity bug (the route is AdminGuard-protected and no data is corrupted). Whether it warrants a fix depends on the team's tolerance for 500s on malformed admin queries.

**Suggested next step:** Validate `status` against the `OrderStatus` enum with a pipe/Zod parse and return a 400 on mismatch, or ignore unknown values.

### apps/api/src/menu/menu.service.ts:38 — Hard-deleting a referenced menu item throws a FK error (500)

**Finding:** `remove(id)` calls `prisma.menuItem.delete()`. The `OrderItem.menuItem` relation (schema.prisma:102) declares no `onDelete`, so Postgres defaults to `Restrict`.

**Context:** Any menu item referenced by an existing order's items cannot be deleted — Prisma raises a foreign-key violation (P2003) that NestJS surfaces as a 500. The admin "delete" action on a dish used in past orders therefore fails with a generic server error rather than a meaningful message. The schema already has an `isAvailable` flag that the menu list/availability queries respect, suggesting soft-delete is the intended retire mechanism.

**Why unconfirmed:** The correct remedy is a product decision — soft-delete (set `isAvailable = false`), block the delete with a 409 + friendly message, or repoint/cascade order items. Each has different data-retention implications for historical order records.

**Suggested next step:** Decide the intended delete semantics for menu items with order history. If soft-delete, switch `remove` to set `isAvailable = false`; if hard-delete must be blocked, catch P2003 and return a 409 explaining the item is referenced by past orders.

## 2026-07-01

### apps/web/src/lib/api.ts:73 — Concurrent token refresh can revoke each other (latent in web app)

**Finding:** `tryRefreshAccessToken` has no in-flight deduplication. The same class of bug was CONFIRMED and fixed in the admin app (`apps/admin/src/lib/api.ts`), where `NotificationBell` issues parallel requests.

**Context:** The server (`auth.service.refresh`) rotates and revokes the refresh token on first use, so two concurrent 401-triggered refreshes with the same token would revoke each other and force a logout. In the web app, however, no concurrent authenticated request path was found — there is no `Promise.all` of `apiJson` calls, no polling, and `refreshProfile` is only invoked sequentially. The mount effect issues a single `/api/auth/me`.

**Why unconfirmed:** No reproducible concurrency path exists in the current web code, so this is a latent/defensive concern rather than a confirmed failure. It would become live if any future screen fires parallel authenticated requests (e.g. a dashboard loading multiple resources at once).

**Suggested next step:** For parity and future-proofing, port the admin app's in-flight refresh dedup (shared promise) to `apps/web/src/lib/api.ts`. Low risk, but applying it without a confirmed repro falls outside the auto-fix discipline — confirm you want the defensive change.

### apps/admin — `lint` script is broken (missing ESLint flat config + plugin deps)

**Finding:** `apps/admin/package.json` declares `"lint": "eslint ."` and depends on `eslint`/`@eslint/js`, but the app has **no `eslint.config.js`**. Under ESLint 10 (flat-config only), `pnpm --filter admin lint` — and therefore `turbo lint` for the whole monorepo — fails with "ESLint couldn't find an eslint.config file". `apps/web` and `apps/api` both ship a config; admin is the only workspace missing one.

**Context:** The web app's config imports `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, and `typescript-eslint`. The admin app does **not** list those three packages in its devDependencies, so web's config cannot simply be copied — the imports would fail. A correct fix means adding those devDeps (to match web) plus an `eslint.config.js`, then `pnpm install`.

**Why unconfirmed:** This is a build-tooling/config defect, not a runtime code bug, and the fix spans package.json + lockfile + a new config file (a dependency/setup decision), which is outside the "minimal scoped code edit" the auto-fix step is limited to. The intended lint ruleset for admin should match the team's convention.

**Suggested next step:** Add `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, and `typescript-eslint` to `apps/admin` devDependencies, copy `apps/web/eslint.config.js` to `apps/admin/eslint.config.js` (identical stack: React 19 + Vite + TS), run `pnpm install`, then `pnpm --filter admin lint` to confirm it passes. Consider promoting the shared config into `packages/` to avoid drift (admin is currently unlinted, so latent lint violations may surface).

### apps/api — Same-day events silently drop off all "upcoming" lists & reminders (date stored at UTC midnight)

**Finding:** The order form uses `<Input type="date">` (OrderPage.tsx:224), which yields a date-only string like `"2026-07-15"`. `orders.service.create` does `eventDate: new Date(dto.eventDate)`, and `new Date("2026-07-15")` is parsed by JS as **UTC midnight** (`2026-07-15T00:00:00.000Z`). Every "upcoming" query then compares `eventDate` against the current instant `now`:
- `orders.service.ts:20` (`findAll` upcoming): `eventDate: { gt: new Date() }`
- `orders.service.ts:103` (`findUpcoming`): `eventDate: { gte: now, lte: cutoff }`
- `notifications.service.ts:125` (`checkUpcomingEvents`): `eventDate: { gte: now, lte: cutoff }`
- `admin.service.ts:85` (`getStats` upcomingOrders): `eventDate: { gt: now }`
- `admin.service.ts:318` (`getAnalytics` upcomingEvents): `eventDate: { gt: now }`

**Context:** The app is Philippines-facing (`en-PH` locale, PHP currency). An event booked for today is stored as `todayT00:00:00Z`, which equals **08:00 PHT** on the event day. From 08:00 PHT onward, `eventDate > now` becomes false, so a catering event scheduled for later that same day (e.g. an 18:00 dinner) vanishes from the dashboard "upcoming" count, the orders "upcoming" filter, the analytics upcoming list, AND stops being eligible for the hourly reminder cron — precisely when staff most need it. The stored `eventDate` also ignores the separate `eventTime` field entirely.

**Why unconfirmed:** The correct semantics is a product/timezone decision: (a) should "upcoming" include events happening today? (almost certainly yes for catering); (b) what timezone defines "today" — the server's, or a fixed business timezone (PHT)? (c) should `eventDate` be combined with `eventTime` at write time so comparisons are precise? The deployment timezone (UTC vs PHT) also affects the exact drop-off moment. Fixing spans 5 call sites and should be coordinated, not patched piecemeal.

**Suggested next step:** Decide the intended "upcoming" definition and timezone. Likely fix: compare against **start of the current day** in the business timezone (e.g. `eventDate >= startOfTodayPHT`) rather than `now`, or persist `eventDate` combined with `eventTime` as a real timestamp at creation. Add a regression test for a same-day event remaining "upcoming" until its event time passes.

### apps/api — 7-day access tokens with no revocation defeat session termination

**Finding:** Access tokens are signed with `expiresIn` defaulting to `'7d'` (`auth.module.ts:24-25`, and `.env.example` sets `JWT_EXPIRES_IN=7d`). Access tokens are stateless JWTs — the only server-side revocation in the system applies to **refresh** tokens (`auth.service.ts:259-299`). There is no access-token version, `jti` denylist, or per-request session check.

**Context:** Every "terminate session" path only revokes/deletes refresh tokens:
- `logout` / `revokeAllTokensForUser` / `revokeSession` → revoke refresh tokens only
- `deleteAccount` → deletes the user (refresh tokens cascade)

Because `JwtAuthGuard` only verifies the JWT signature+expiry and `AdminGuard` checks `isSuperAdmin` (not token validity), a still-valid access token keeps working on protected routes for **up to 7 days** after "revocation." Concretely: revoking a compromised admin's sessions does **not** lock them out of `AdminGuard` routes until their access token naturally expires. (Auth routes that re-read the user by id — `me`, `deleteMe`, `resend-verification` — do reject a deleted user, which limits but doesn't eliminate the blast radius.)

**Why unconfirmed:** The remediation is a token-policy/design decision, not a minimal code edit: (a) shorten access-token TTL to minutes and lean on the existing refresh-rotation flow (both `apps/admin` and `apps/web` api clients already implement 401→refresh→retry), and/or (b) add a token/session version claim checked on each request against the DB, and/or (c) maintain an access-token denylist. Option (a) is close to a one-line default change but alters session UX and should be an explicit team choice.

**Suggested next step:** Decide the access-token lifetime + revocation strategy. Recommended: set `JWT_EXPIRES_IN` to a short value (e.g. `15m`) so refresh rotation governs session lifetime, and consider a `tokenVersion` claim bumped on logout/revoke/password-reset for immediate invalidation. Verify the refresh flow handles the shorter TTL smoothly under concurrent requests (see the admin refresh-dedup fix already applied).

### apps/api — Superadmin `bootstrap` endpoint: weak rate limit + non-constant-time secret compare

**Finding:** `POST /api/admin/bootstrap` is `@PublicRoute()` (admin.controller.ts:37-41) and grants superadmin to any existing user when given the correct `ADMIN_BOOTSTRAP_SECRET`. The secret check is `secret !== expectedSecret` (admin.service.ts:38) — a **non-constant-time** string comparison. The endpoint carries **no `@Throttle`**, so it is governed only by the global ThrottlerGuard (120 requests/min), not the stricter `AUTH_THROTTLE` (10/min) used on the login/register/reset endpoints.

**Context:** This is a public privilege-escalation endpoint. 120 attempts/min is a generous brute-force budget for a shared secret, and the codebase already establishes the constant-time pattern elsewhere — `jwt-auth.guard.ts:39` uses `crypto.timingSafeEqual` for the API key — but `bootstrap` does not follow it.

**Why unconfirmed:** Neither issue has a cleanly reproducible failure scenario suitable for auto-fixing: network timing attacks against a high-entropy secret over HTTP are largely theoretical (jitter dominates), and the appropriate rate-limit value is a policy decision. Both are legitimate hardening items rather than functional bugs.

**Suggested next step:** (1) Apply a strict `@Throttle` to the bootstrap route (e.g. the same 10/min budget as auth endpoints, or tighter). (2) Replace `secret !== expectedSecret` with a length-checked `crypto.timingSafeEqual` comparison, mirroring `jwt-auth.guard.ts`. (3) Consider disabling the endpoint once at least one superadmin exists.

---

## Resolved (2026-07-01)

The following previously-logged items were implemented and committed on `dev-local`:

- **admin ESLint config** → `aa7bd46` — added `apps/admin/eslint.config.js` (mirrors web) + the three plugin devDeps; `pnpm --filter admin lint` now runs. It surfaced **11 pre-existing code-quality violations** in admin source (react-hooks `set-state-in-effect`, `purity` on `Date.now()` in render, `react-refresh` exports) that were previously invisible — these are a separate code-quality cleanup, not the config defect.
- **short access-token TTL** → `d606b60` — default `JWT_EXPIRES_IN` changed `7d` → `15m` (code default + `.env.example`), so refresh-token rotation governs session lifetime. Did NOT add a `tokenVersion` claim (out of scope); immediate cross-device revocation still relies on refresh-token revocation + short TTL.
- **same-day events dropping off upcoming lists** → `54d373b` — added `common/date.util.ts#startOfUtcDay` and switched the 3 UI "upcoming list" queries (`orders.findAll` upcoming, `admin.getStats`, `admin.getAnalytics`) from `gt: now` to `gte: startOfUtcDay(now)`. The 2 reminder-window queries were left as-is (they already fire ~a day ahead correctly; changing them risked duplicate/past reminders).

Still open for a decision: notification per-admin reminder window, API-key guard `req.user`, unvalidated order-status query, menu hard-delete FK, web refresh-race parity, bootstrap endpoint hardening.

## 2026-07-02

### apps/admin/src/pages/LoginPage.tsx:16 — `navigate()` called during render (CONFIRMED bug, deferred)

**Finding:** The already-authenticated redirect calls `navigate()` in the component render body:
```tsx
if (isAuthenticated) {
  navigate('/dashboard', { replace: true });
  return null;
}
```

**Context:** Calling `navigate()` (a router state update) synchronously during render is a React anti-pattern — it can produce a "Cannot update a component (Router) while rendering a different component (LoginPage)" warning and, in some flows, a redundant render. It triggers when an authenticated admin lands on `/login`. Every other guard in the codebase uses the declarative pattern (`RequireAdmin`, web `RequireAuth`/`RequireAnonymous` all `return <Navigate .../>`).

**Why deferred (not auto-fixed):** This is a CONFIRMED bug with a clear fix, but `LoginPage.tsx` currently has ~16 lines of pre-existing uncommitted working-tree changes, and they overlap the redirect area. Auto-committing would bundle that WIP into the fix commit (the same commit-hygiene issue flagged in cycle 13, still awaiting your preference). Holding until you say how to handle dirty-file fixes.

**Exact fix:** import `Navigate` from `react-router-dom` and replace the block with:
```tsx
if (isAuthenticated) {
  return <Navigate to="/dashboard" replace />;
}
```
(Keep `useNavigate` for the post-login `navigate('/dashboard')` in `handleSubmit`.)

**Resolved 2026-09-02:** the LoginPage working-tree changes were committed with the
catering-pivot tree commit, and the exact fix above landed in
`fix(admin): redirect authenticated visits to /login declaratively`. Verified in the
running app — an authenticated visit to `/login` redirects to `/dashboard` with no
console warnings.
