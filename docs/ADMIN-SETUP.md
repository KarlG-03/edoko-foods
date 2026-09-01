# Admin Setup

## Seeded Admin Account

The database seed creates the first superadmin from environment variables — no credentials are stored in the repo. Set them in `apps/api/.env` first:

```env
SEED_ADMIN_EMAIL=you@example.com
SEED_ADMIN_PASSWORD=a-strong-password
```

Run the seed (safe to re-run — uses upsert):

```bash
pnpm --filter api prisma:seed
```

Then open `http://localhost:5191` and sign in with those credentials.

---

## Manual Bootstrap (alternative / production)

Use this if you need to promote a different account on a server where you can't run the seed directly.

### Prerequisites

- API running on `http://localhost:2010`
- `ADMIN_BOOTSTRAP_SECRET` set in `apps/api/.env` — use a long random value and never commit it:

```env
ADMIN_BOOTSTRAP_SECRET=<generate with: openssl rand -hex 32>
```

### Step 1 — Register an account

```bash
curl -X POST http://localhost:2010/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"YourPassword1!"}'
```

### Step 2 — Promote to superadmin

```bash
curl -X POST http://localhost:2010/api/admin/bootstrap \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","secret":"<your ADMIN_BOOTSTRAP_SECRET>"}'
```

Expected response:
```json
{ "message": "you@example.com is now a superadmin" }
```

### Step 3 — Log in to the admin panel

Open `http://localhost:5191` and sign in.

---

## URLs (local)

| App         | URL                        |
|-------------|----------------------------|
| Web (customer) | http://localhost:5190   |
| Admin panel | http://localhost:5191      |
| API         | http://localhost:2010      |

---

## Production

Replace `http://localhost:2010` with your deployed API URL, and set `ADMIN_BOOTSTRAP_SECRET` in the Render dashboard environment variables.

> The bootstrap endpoint can be called multiple times to promote additional accounts. It does nothing if the account is already a superadmin.
