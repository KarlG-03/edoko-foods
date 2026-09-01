# Edoko Foods — Admin

Superadmin SPA for the Edoko Foods catering business — manage the menu, catering orders, users, sessions, and notification settings, with an analytics dashboard. Vite + React 19 + Tailwind + Recharts, sharing `@repo/ui` with the storefront. Runs on port **5191** in development.

## Pages

| Route | Page |
|-------|------|
| `/login` | Email/password sign-in (superadmin only) |
| `/dashboard` | Overview stats |
| `/menu` | Menu CRUD |
| `/orders` | Order list, filters, status updates |
| `/analytics` | Revenue and order analytics |
| `/notification-settings` | Per-admin notification preferences |
| `/users` | User management |
| `/users/:id/sessions` | Active sessions per user |

Auth uses short-lived access tokens with refresh-token rotation (`src/contexts/AuthContext.tsx`, `src/lib/api.ts`).

## Development

From the repo root:

```bash
pnpm install
cp apps/admin/.env.example apps/admin/.env.local
pnpm dev:admin
```

Create the first superadmin via the seed or bootstrap endpoint — see `docs/ADMIN-SETUP.md`.

## Environment

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | API origin (e.g. `http://127.0.0.1:2010` locally) |

Inlined at build time; redeploy after changing it.

## Scripts

`pnpm --filter admin <script>`: `dev`, `build`, `preview`, `lint`, `typecheck`, `test` (Vitest).
