# Edoko Foods — API

NestJS 11 + Prisma 6 + PostgreSQL backend for the Edoko Foods catering platform. Runs on port **2010** in development, all routes under the `/api` prefix.

## Modules

| Module | Responsibility |
|--------|----------------|
| `auth` | Register/login, Google sign-in, email verification, password reset, refresh-token rotation |
| `admin` | Superadmin bootstrap, stats, analytics, user/session management |
| `menu` | Public menu read + admin CRUD |
| `orders` | Public catering order submission (policy-validated, throttled), admin order management, `GET /orders/policy` |
| `notifications` | In-app + email notifications, hourly upcoming-event reminder cron |
| `email` | Resend-backed transactional email (degrades to log-only when unconfigured) |
| `health` | `GET /api/health` |

Security: global `JwtAuthGuard` with `@PublicRoute()` opt-out, `AdminGuard` on admin routes, global throttling (stricter per-route limits on auth and order submission), Helmet, CORS allow-list, validation pipes (`whitelist` + `forbidNonWhitelisted`).

## Development

From the repo root:

```bash
pnpm install
pnpm db:up                                  # Postgres via docker compose
cp apps/api/.env.example apps/api/.env      # fill in secrets + SEED_ADMIN_* vars
pnpm db:migrate
pnpm --filter api prisma:seed               # optional demo data + first admin
pnpm dev:api
```

## Scripts

`pnpm --filter api <script>`: `dev`, `build`, `lint`, `typecheck`, `test` (Jest unit), `test:e2e`, `prisma:seed`, `prisma:migrate`.

## Booking policy

Public order submissions are validated against configurable rules (defaults: 3 days' lead time, 10-guest minimum) — see `ORDER_MIN_LEAD_DAYS` / `ORDER_MIN_GUESTS` in `.env.example` and `src/orders/order-policy.service.ts`.
