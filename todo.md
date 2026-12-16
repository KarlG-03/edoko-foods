# Edoko Foods — Improvement Backlog

Remaining improvements from the 2026-09 codebase review, roughly in priority order.
Confirmed bugs live in `.claude/bug-confirmations.md` (not duplicated here); feature-loop output goes to `.claude/feature-backlog.md`.

## P0 — Do before launch

- [ ] **Rotate leaked credentials.** `Admin123!`, the personal admin email, and `ADMIN_BOOTSTRAP_SECRET=edoko-admin-2026` are still in git history even though the files are scrubbed. Change the password, pick a new bootstrap secret, and set `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `apps/api/.env`.
- [ ] **Replace placeholder contact info** in `apps/web/src/config.ts` — phone is `+63 900 000 0000`, email `hello@edokofoods.com`, and the Facebook/Instagram links point at bare `facebook.com` / `instagram.com`. Also replace the hot-linked Unsplash `HERO_IMAGE_URL` with an owned asset.
- [x] **Commit the working tree** — done 2026-09-02 (`chore: commit catering-pivot working tree`), including the Prisma migrations fresh environments need.

## P1 — Catering product gaps (highest business value)

- [ ] **Quote lifecycle**: quote → adjust line items → accept, with admin ability to edit an order after submission (today `PATCH :id/status` is the only mutation). Includes quote expiry and an audit trail.
- [ ] **Payments/deposits**: `Payment` model, deposit percentage, balance due, receipt email. (PayMongo/GCash are the local-market options; Stripe scaffolding was removed as dead code.)
- [ ] **Customer records**: `Customer` model keyed by email/phone instead of denormalized strings per order — enables history, repeat-customer lookup, and a CRM view in admin.
- [ ] **Order status lookup for customers**: a public page (token-in-email link) so customers can check their booking; add cancel/reschedule request flow.
- [x] **Admin-created orders** — done 2026-12-17: `POST /api/orders/manual`; only name and date are required, menu items are optional.
- [ ] **Admin calendar view + kitchen prep sheet**: orders are a flat list; add day/week calendar and a printable prep/packing list per event date.
- [ ] **Per-pax pricing structure**: serving sizes ("serves 8", "50 pax") live in free-text descriptions; model servings/pax on `MenuItem` and reconcile against `guestCount`.
- [ ] **Per-day capacity / blackout dates**: policy now enforces lead time + guest minimum, but nothing caps events per day or blocks holidays.
- [ ] **Dietary/allergen structure**: currently folded into one free-text `specialRequests` field.
- [ ] **Landing-page enquiry form**: currently the only contact path is the hardcoded phone/email.

## P2 — Robustness & security

- [ ] **Money as `Decimal`** (or integer centavos): `MenuItem.price`, `Order.totalAmount`, `OrderItem.subtotal` are `Float` — summation and revenue aggregation will drift. Needs a migration + code sweep.
- [ ] **Model `eventDate`+`eventTime` as one timestamp** (or store timezone-aware): `eventTime` is a raw string and all upcoming/reminder logic is date-only and timezone-fragile.
- [ ] **httpOnly cookie sessions**: tokens live in `localStorage` (XSS-exposed) in both frontends.
- [x] **Frontend error boundaries** — done 2026-09-02: shared `ErrorBoundary` in `@repo/ui`, mounted at both app roots.
- [ ] **Notification outbox/retry**: side effects remain fire-and-forget with log-only failure handling (a real outbox needs a table + retry worker — design decision). *Partially done 2026-09-02:* `checkUpcomingEvents` no longer re-queries admins per order, and emails fan out via `Promise.allSettled` instead of sequential awaits.
- [x] **Anti-spam beyond throttling** — done 2026-09-02: hidden `website` honeypot (400) and duplicate email + event date detection (409) on `POST /api/orders`, with unit tests.
- [x] **Refactor the React-compiler lint warnings** — done 2026-09-02: all 8 admin sites fixed (promise-chain loaders, load-timestamp instead of `Date.now()` in render); `set-state-in-effect` / `purity` restored to errors in both frontends.

## P3 — Hygiene & DX

- [x] **Split `AnalyticsPage.tsx`** — done 2026-09-02: extracted `components/analytics/` sections; chart colors now come from the theme tokens in `index.css` (dark-mode aware).
- [x] **Remove `docs/USING-TEMPLATE.md`** — done 2026-09-02.
- [ ] **Consolidate rule systems**: `.claude/CLAUDE.md` and `.cursor/rules/*` overlap (`.github/instructions` was deleted); keep one source of truth.
- [ ] **E2E coverage**: `apps/api/test/` has only a health-check smoke test; add e2e for the public order flow and auth. No frontend component tests yet (unit tests cover libs only).
- [x] **Code-split the admin bundle** — done 2026-09-02: routes lazy-load; main chunk 740 kB → 325 kB, Recharts ships only with `/analytics`.
- [x] **Fix the `dev-local` LoginPage WIP** — done 2026-09-02: rebrand committed with the tree, navigate-in-render fixed with `<Navigate replace>` (bug-confirmations #7).
