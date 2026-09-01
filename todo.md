# Edoko Foods — Improvement Backlog

Remaining improvements from the 2026-09 codebase review, roughly in priority order.
Confirmed bugs live in `.claude/bug-confirmations.md` (not duplicated here); feature-loop output goes to `.claude/feature-backlog.md`.

## P0 — Do before launch

- [ ] **Rotate leaked credentials.** `Admin123!`, the personal admin email, and `ADMIN_BOOTSTRAP_SECRET=edoko-admin-2026` are still in git history even though the files are scrubbed. Change the password, pick a new bootstrap secret, and set `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `apps/api/.env`.
- [ ] **Replace placeholder contact info** in `apps/web/src/config.ts` — phone is `+63 900 000 0000`, email `hello@edokofoods.com`, and the Facebook/Instagram links point at bare `facebook.com` / `instagram.com`. Also replace the hot-linked Unsplash `HERO_IMAGE_URL` with an owned asset.
- [ ] **Commit the working tree** — ~50 modified/untracked files including the Prisma migrations (`20260609074253_init`, `20260622110139_add_notify_on_new_order`), which fresh environments need.

## P1 — Catering product gaps (highest business value)

- [ ] **Quote lifecycle**: quote → adjust line items → accept, with admin ability to edit an order after submission (today `PATCH :id/status` is the only mutation). Includes quote expiry and an audit trail.
- [ ] **Payments/deposits**: `Payment` model, deposit percentage, balance due, receipt email. (PayMongo/GCash are the local-market options; Stripe scaffolding was removed as dead code.)
- [ ] **Customer records**: `Customer` model keyed by email/phone instead of denormalized strings per order — enables history, repeat-customer lookup, and a CRM view in admin.
- [ ] **Order status lookup for customers**: a public page (token-in-email link) so customers can check their booking; add cancel/reschedule request flow.
- [ ] **Admin-created orders**: phone/walk-in bookings can't be entered today.
- [ ] **Admin calendar view + kitchen prep sheet**: orders are a flat list; add day/week calendar and a printable prep/packing list per event date.
- [ ] **Per-pax pricing structure**: serving sizes ("serves 8", "50 pax") live in free-text descriptions; model servings/pax on `MenuItem` and reconcile against `guestCount`.
- [ ] **Per-day capacity / blackout dates**: policy now enforces lead time + guest minimum, but nothing caps events per day or blocks holidays.
- [ ] **Dietary/allergen structure**: currently folded into one free-text `specialRequests` field.
- [ ] **Landing-page enquiry form**: currently the only contact path is the hardcoded phone/email.

## P2 — Robustness & security

- [ ] **Money as `Decimal`** (or integer centavos): `MenuItem.price`, `Order.totalAmount`, `OrderItem.subtotal` are `Float` — summation and revenue aggregation will drift. Needs a migration + code sweep.
- [ ] **Model `eventDate`+`eventTime` as one timestamp** (or store timezone-aware): `eventTime` is a raw string and all upcoming/reminder logic is date-only and timezone-fragile.
- [ ] **httpOnly cookie sessions**: tokens live in `localStorage` (XSS-exposed) in both frontends.
- [ ] **Frontend error boundaries**: neither `apps/web` nor `apps/admin` has one; a render error white-screens the app.
- [ ] **Notification outbox/retry**: order side effects (admin notification, customer email) are fire-and-forget with a log-only `.catch`; `checkUpcomingEvents` loops with sequential awaits and re-queries admins per order.
- [ ] **Anti-spam beyond throttling** on `POST /api/orders`: honeypot field and/or duplicate-submission detection (same email + event date).
- [ ] **Refactor the React-compiler lint warnings**: `set-state-in-effect` / `purity` are downgraded to warnings in both frontends (8 sites, mostly fetch-on-mount patterns) — fix properly and restore them to errors.

## P3 — Hygiene & DX

- [ ] **Split `AnalyticsPage.tsx`** (421 lines) — exceeds the project's 300-line file limit; extract chart sections and move hardcoded chart colors to theme tokens.
- [ ] **Remove `docs/USING-TEMPLATE.md`** — boilerplate-template instructions that belong in the template repo, not a client repo.
- [ ] **Consolidate rule systems**: `.claude/CLAUDE.md` and `.cursor/rules/*` overlap (`.github/instructions` was deleted); keep one source of truth.
- [ ] **E2E coverage**: `apps/api/test/` has only a health-check smoke test; add e2e for the public order flow and auth. No frontend component tests yet (unit tests cover libs only).
- [ ] **Code-split the admin bundle** — 740 kB main chunk (Vite warns); lazy-load routes, starting with Recharts on `/analytics`.
- [ ] **Fix the `dev-local` LoginPage WIP** so the tracked navigate-in-render bug fix (bug-confirmations #7) can land.
