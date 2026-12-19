# Admin Setup

There are no passwords. An admin enters their email on the sign-in page and gets a link that works once, for 15 minutes.

## Who can sign in

Only the addresses in `ADMIN_EMAILS` on the API:

```env
ADMIN_EMAILS=you@example.com,partner@example.com
ADMIN_APP_URL=http://localhost:5191
```

- The first sign-in creates the account as a superadmin; there is nothing to seed or bootstrap.
- An address that isn't listed sees the same "Check your email" screen, but no email is sent.
- Removing an address and restarting the API ends its sessions.
- An empty `ADMIN_EMAILS` lets nobody in.

`ADMIN_APP_URL` is the admin console's origin, used to build the link in the email.

## Local development

Leave `RESEND_API_KEY` empty and set `NODE_ENV=development` in `apps/api/.env`. The API then prints the sign-in link to its console instead of emailing it.

1. Open `http://localhost:5191` and enter an address from `ADMIN_EMAILS`.
2. Copy the link from the API console and open it.

## Production

Set these on the API:

| Variable | Value |
|----------|-------|
| `ADMIN_EMAILS` | Comma-separated admin addresses |
| `ADMIN_APP_URL` | Admin console origin, e.g. `https://admin.edoko-foods.app` |
| `RESEND_API_KEY` | Resend API key |
| `EMAIL_FROM` | Sender on a domain verified in Resend |

Without a working Resend setup nobody can sign in. Resend's shared `onboarding@resend.dev` sender only delivers to the Resend account owner's own address.

## URLs (local)

| App         | URL                        |
|-------------|----------------------------|
| Web (customer) | http://localhost:5190   |
| Admin panel | http://localhost:5191      |
| API         | http://localhost:2010      |
