# Edoko Foods — Storefront

Public customer-facing site for the Edoko Foods catering business: browse the menu, build an order, and submit a catering request for an event. Vite + React 19 + Tailwind, sharing `@repo/ui` with the admin app. Runs on port **5190** in development.

## Pages

| Route | Page |
|-------|------|
| `/` | Landing page |
| `/menu` | Menu — search, category filter, add dishes to the order |
| `/order` | Four-step wizard: dishes → event details → contact → review |
| `/order/success` | Confirmation with order reference |

The cart lives in React context backed by `localStorage` (`src/stores/cart.tsx`). Booking rules (minimum lead days, minimum guests) are fetched from `GET /api/orders/policy` with local fallbacks (`src/lib/orderPolicy.ts`).

## Development

From the repo root:

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev:web
```

## Environment

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | API origin (e.g. `http://127.0.0.1:2010` locally) |
| `VITE_GA_MEASUREMENT_ID` | Optional — enables Google Analytics 4 (loaded from `index.html`) |

Both are inlined at build time; redeploy after changing them.

## Scripts

`pnpm --filter web <script>`: `dev`, `build`, `preview`, `lint`, `typecheck`, `test` (Vitest).
