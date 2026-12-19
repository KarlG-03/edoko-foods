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

The API build script uses `DATABASE_URL`, or falls back to `POSTGRES_PRISMA_URL` (Neon on Vercel). If both are missing at build time, the deploy fails with a clear error — check the Storage links per environment. Migrations run over the direct connection (`DATABASE_URL_UNPOOLED`, injected by Neon) because Neon's pooled endpoint does not support the advisory locks `prisma migrate deploy` takes; the function itself uses the pooled `DATABASE_URL`.

## Environment variables

### API (root project)

Required:

- `NODE_ENV=production`
- `DATABASE_URL` (from the Vercel Storage → Postgres link)
- `JWT_SECRET`
- `CORS_ORIGIN` (comma-separated browser origins for web + admin; no paths)
- `ADMIN_EMAILS` (comma-separated addresses that may sign in to the admin — see `docs/ADMIN-SETUP.md`)
- `ADMIN_APP_URL` (admin origin, used in the emailed sign-in link)
- `RESEND_API_KEY` + `EMAIL_FROM` (admin sign-in depends on them)

Common:

- `WEB_APP_URL` (storefront origin, used in email links)
- `ORDER_MIN_LEAD_DAYS` / `ORDER_MIN_GUESTS` (booking policy; defaults 3 / 10)

### Web (`apps/web`)

- `VITE_API_URL` (e.g. `https://api.edoko.karlgg.dev`)
- `VITE_GA_MEASUREMENT_ID` (optional, Google Analytics 4)

Build-time values — redeploy after changing.

### Admin (`apps/admin`)

- `VITE_API_URL` (e.g. `https://api.edoko.karlgg.dev`)

## Custom domains

| Service | Example domain | Vercel project |
|---------|----------------|----------------|
| Web | `https://edoko.karlgg.dev` | Web (`apps/web`) — not deployed yet |
| API | `https://api.edoko.karlgg.dev` | `edoko-api` (root, function region `sin1`) |
| Admin | `https://admin.edoko.karlgg.dev` | `edoko-admin` (`apps/admin`) |

Set `CORS_ORIGIN` on the API to the web + admin origins, and `WEB_APP_URL` to the web origin. While testing before custom domains are live, add the `*.vercel.app` hosts to `CORS_ORIGIN` temporarily.

### DNS

For each custom domain in Vercel → Project → Domains, add the record Vercel shows (usually **CNAME** to `cname.vercel-dns.com`). `karlgg.dev` DNS is on Cloudflare: set these records to **DNS only** (grey cloud) so Vercel can issue the certificate.

`EMAIL_FROM` sends from `noreply@karlgg.dev`, so `karlgg.dev` must be a verified domain in Resend (Resend → Domains, then add its DKIM/SPF records in Cloudflare). Until it is, sign-in requests fail with `502` and the API logs `domain is not verified`. After DNS propagates, remove or pause any matching Render services (`render.yaml` is the alternative deploy target).
