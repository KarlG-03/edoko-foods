# Edoko Foods

Catering & food‑order platform for **Edoko Foods**. A customer‑facing storefront for browsing the menu and placing event‑catering orders, plus an admin console for recording and managing orders.

Built as a pnpm monorepo: NestJS API, a Vite + React storefront, and a Vite + React admin console, sharing a branded design system.

## Apps

| App | Path | Purpose | Port (dev) |
|-----|------|---------|------------|
| API | `apps/api` | NestJS API (menu, orders, auth, admin, notifications) | 2010 |
| Web | `apps/web` | Public storefront — browse menu, build an order, checkout | 5190 |
| Admin | `apps/admin` | Admin console — list orders, add orders by hand, write notes | 5191 |

Shared, branded UI primitives + brand art live in `packages/ui` (`@repo/ui`).

## Design system

The "Charcoal & Ember" identity is a warm, appetising catering palette — cream canvas, ember‑terracotta primary, golden accent, espresso ink — defined as theme tokens in each app's `src/index.css`. `packages/ui` ships the `Logo`, `HeroScene`, `WaveDivider`, and category‑keyed `DishArt` illustrations, plus brand utilities (`bg-brand-gradient`, `shadow-card`, `glass`, `font-display`, motion helpers).

## Storefront flow

1. **Browse the menu** (`/menu`) — search, filter by category, add dishes to your order.
2. **Place your order** (`/order`) — a four‑step wizard: dishes → event details (date, time, venue, guests) → contact → review.
3. **Confirmation** (`/order/success`) — order reference and next steps.

The cart is shared across the menu, order wizard, and header badge (React context + `localStorage`).

## Quick start

```bash
pnpm install
pnpm db:up
cp apps/api/.env.example apps/api/.env       # fill in secrets + SEED_ADMIN_* vars
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local

pnpm db:migrate
pnpm --filter api prisma:seed   # optional demo data + first admin
pnpm dev
```

- Storefront: http://localhost:5190
- Admin: http://localhost:5191
- API health: http://localhost:2010/api/health

## First admin user

1. Register an account, then bootstrap superadmin (uses `ADMIN_BOOTSTRAP_SECRET` from API env):

```bash
curl -X POST http://localhost:2010/api/admin/bootstrap \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@edokofoods.com","secret":"YOUR_ADMIN_BOOTSTRAP_SECRET"}'
```

2. Sign in at http://localhost:5191/login

See `docs/ADMIN-SETUP.md` for the full flow (including the env-driven seed).

## API surface

Public (storefront): `GET /api/menu`, `POST /api/orders`.
Admin (guarded): menu CRUD, order management + status, manual orders (`POST /api/orders/manual`), order editing (`PUT /api/orders/:id`), order notes, users, sessions, notifications, stats.

API security: global JWT guard with `@PublicRoute()` opt‑out, rate limiting, Helmet, CORS, validation pipes, refresh‑token rotation, optional `X‑API‑Key` for scripts.

## Deploy

- **Vercel**: `docs/DEPLOY-VERCEL.md` (3 projects: API, web, admin)
- **Render**: `render.yaml` blueprint (Postgres + API + 2 static sites)

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | API + storefront + admin |
| `pnpm build` | Build all packages |
| `pnpm lint` | Lint all apps |
| `pnpm typecheck` | Typecheck all apps |
| `pnpm test` | Run all test suites |
| `pnpm db:migrate` | Prisma migrate dev (local) |
| `pnpm db:migrate:deploy` | Apply migrations (CI/prod) |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests, and build on every push to `main` and every PR.

## License

Private / UNLICENSED.
