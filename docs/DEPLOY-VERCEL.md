# Deploy to Vercel

This repo is a pnpm monorepo with three deployables:

- `apps/web` (Vite SPA — storefront)
- `apps/admin` (Vite SPA — admin console)
- `apps/api` (NestJS API, deployed as a single Vercel Serverless Function)

## Vercel projects

Create **three** Vercel projects pointing at the same GitHub repo.

**Important:** In each project's Vercel settings → **Root Directory**, use the values below. If all three are `.`, Git deploys for the API will miss rewrites and return `404 NOT_FOUND` (browser shows this as a CORS error).

| Vercel project | Root directory (dashboard) | Config file | Output |
|---------------|---------------------------|-------------|--------|
| API | `.` (repository root) | `vercel.json` at repo root | Serverless `api/index.js` |
| Web | `apps/web` | `apps/web/vercel.json` | `dist/` |
| Admin | `apps/admin` | `apps/admin/vercel.json` | `dist/` |

`apps/api/vercel.json` is kept in sync with the root file for backward compatibility.

### Database (Vercel Storage → Neon)

Attach a Postgres (Neon) Storage resource to the API project per environment:

| Storage resource | Vercel environments | Purpose |
|------------------|---------------------|---------|
| Production DB | **Production** only | Live data |
| Dev DB | **Preview** + **Development** | PR previews / `vercel dev` (separate empty DB; migrations run on deploy) |

Do not point Preview/Development at the production database. Each resource injects its own `DATABASE_URL` (and related `POSTGRES_*` / `PG*` vars). Non-database secrets (`JWT_SECRET`, `CORS_ORIGIN`, etc.) must still exist per environment on the API project.

### Install command (all projects)

```bash
corepack enable && corepack prepare pnpm@10.33.0 --activate && pnpm install --frozen-lockfile
```

### Build commands

- Web: `pnpm --filter web build`
- Admin: `pnpm --filter admin build`
- API: `bash scripts/vercel-api-build.sh`

The API build script uses `DATABASE_URL`, or falls back to `POSTGRES_PRISMA_URL` (Neon on Vercel). If both are missing at build time, the deploy fails with a clear error — check the Storage links per environment.

## Environment variables

### API (root project)

Required:

- `NODE_ENV=production`
- `DATABASE_URL` (from the Vercel Storage → Postgres link)
- `JWT_SECRET`
- `CORS_ORIGIN` (comma-separated browser origins for web + admin; no paths)

Common:

- `RESEND_API_KEY` + `EMAIL_FROM` (transactional email; log-only when unset)
- `WEB_APP_URL` (storefront origin, used in email links)
- `ADMIN_BOOTSTRAP_SECRET` (long random value — see `docs/ADMIN-SETUP.md`)
- `GOOGLE_CLIENT_ID` (only if Google sign-in is used)
- `ORDER_MIN_LEAD_DAYS` / `ORDER_MIN_GUESTS` (booking policy; defaults 3 / 10)

### Web (`apps/web`)

- `VITE_API_URL` (e.g. `https://api.edoko-foods.app`)
- `VITE_GA_MEASUREMENT_ID` (optional, Google Analytics 4)

Build-time values — redeploy after changing.

### Admin (`apps/admin`)

- `VITE_API_URL` (e.g. `https://api.edoko-foods.app`)

## Custom domains

| Service | Example domain | Vercel project |
|---------|----------------|----------------|
| Web | `https://www.edoko-foods.app` | Web (`apps/web`) |
| API | `https://api.edoko-foods.app` | API (root) |
| Admin | `https://admin.edoko-foods.app` | Admin (`apps/admin`) |

Set `CORS_ORIGIN` on the API to the web + admin origins, and `WEB_APP_URL` to the web origin. While testing before custom domains are live, add the `*.vercel.app` hosts to `CORS_ORIGIN` temporarily.

### DNS

For each custom domain in Vercel → Project → Domains, add the record Vercel shows (usually **CNAME** to `cname.vercel-dns.com`). After DNS propagates, remove or pause any matching Render services (`render.yaml` is the alternative deploy target).
