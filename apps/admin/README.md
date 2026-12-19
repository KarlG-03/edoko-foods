# Edoko Foods — Admin

Superadmin SPA for the Edoko Foods catering business — see the week ahead at a glance, list orders, add them by hand, and write notes on them. Vite + React 19 + Tailwind, sharing `@repo/ui` with the storefront. Runs on port **5191** in development.

## Pages

| Route | Page |
|-------|------|
| `/login` | Enter your email to get a sign-in link |
| `/login/verify` | Where the emailed link lands; `?token=` is traded for a session |
| `/dashboard` | Landing page: the next 7 days' events and guests, the value booked this month, and upcoming orders still to confirm or price |
| `/orders` | Order list, add and edit orders, notes, status updates; `?order=<id>` opens that order |
| `/profile` | The signed-in admin's account details; opened from the profile menu in the header, which also holds sign out |

The admin is deliberately limited to the dashboard, orders, and a read-only profile while it is being remodelled. The dashboard is worked out in the browser from the same order list (`src/lib/dashboard.ts`). The API still serves menu, user, notification, and analytics endpoints.

Auth uses short-lived access tokens with refresh-token rotation (`src/contexts/AuthContext.tsx`, `src/lib/api.ts`).

## Development

From the repo root:

```bash
pnpm install
cp apps/admin/.env.example apps/admin/.env.local
pnpm dev:admin
```

Set `ADMIN_EMAILS` on the API to choose who can sign in — see `docs/ADMIN-SETUP.md`.

## Environment

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | API origin (e.g. `http://127.0.0.1:2010` locally) |

Inlined at build time; redeploy after changing it.

## Scripts

`pnpm --filter admin <script>`: `dev`, `build`, `preview`, `lint`, `typecheck`, `test` (Vitest).
