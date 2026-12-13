# Deployment handoff

StockPilot has no hosted demo yet. These steps prepare a deployment without assuming a particular hosting provider.

## Vercel for a portfolio demo

Vercel's free Hobby plan can host a personal, non-commercial demo, but this repository is **not a one-click Vercel deployment**. The Vite web app can be served as static output. The Express API must run as a Vercel Function, with the web app's `/api/*` requests routed to it. Keep the web and API on one public origin so the current session cookie behavior is preserved.

PostgreSQL is a separate persistent service; Vercel no longer provides its own Postgres product for new projects. Choose a Marketplace or external provider with a connection pool appropriate for serverless functions. Run migrations once as a release step, never on each function invocation. Configure the API secrets and an SMTP sender before enabling registration and invitations on a public site. Check the database and mail provider's own free-tier limits separately.

Vercel's [Hobby terms](https://vercel.com/docs/plans/hobby) limit that plan to personal, non-commercial use. A real shop operating its business on StockPilot would need hosting terms that permit commercial use. See Vercel's [Express deployment guide](https://vercel.com/docs/frameworks/backend/express) and [Postgres options](https://vercel.com/docs/postgres) for the current platform requirements.

## Required services

- PostgreSQL 16 with a persistent volume and backups.
- A Node.js 22+ service for the API, reachable through an HTTPS reverse proxy.
- A static web host for `apps/web/dist`. Route `/api/*` to the API **without removing `/api`**; serve the web app for other paths, including `/?invite=...`.
- An SMTP account that can send invitation and account verification emails.

## Configure

Set these secrets and settings on the API service, outside the repository:

| Variable                                               | Value                                                                             |
| ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `DATABASE_URL`                                         | PostgreSQL connection string with TLS when the database is remote                 |
| `JWT_SECRET`                                           | Random secret of at least 32 characters; keep the same value across API instances |
| `NODE_ENV`                                             | `production`                                                                      |
| `PORT`                                                 | API listener port                                                                 |
| `WEB_ORIGIN`                                           | Exact public HTTPS origin of the web app, with no trailing slash                  |
| `MAIL_PROVIDER`                                        | `smtp`                                                                            |
| `MAIL_FROM_ADDRESS`                                    | Verified sender address and display name                                          |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | SMTP provider settings                                                            |

The browser calls same-origin `/api`; the reverse proxy should terminate HTTPS. Production session cookies require HTTPS. Do not place the database URL, JWT secret, or SMTP credentials in Vite variables or the static host.

## Build and release

Run from the repository root in a build environment with Node.js 22+:

```bash
npm ci
npm run typecheck
npm test
npm run build
```

The API build copies SQL migrations into `apps/api/dist/db/migrations`. Before switching traffic to the new API, back up the database and apply migrations once:

```bash
npm run db:migrate:prod -w @stockpilot/api
npm run start -w @stockpilot/api
```

Serve `apps/web/dist` as static files. The migration command uses the same `DATABASE_URL` as the API. Deploy the API and web assets from the same commit.

## Release checks

1. Check `GET /api/health` through the public HTTPS origin.
2. Register a disposable shop and confirm sign-in survives a refresh.
3. Add a product, record stock, create and complete an order, and confirm the product ledger and dashboard agree.
4. Send an invitation to an address controlled by the tester. Confirm the email link opens the public HTTPS site, staff can accept it, and restricted permissions are enforced.
5. Check account verification email and password change with a controlled account.
6. Review the main flows at phone, tablet, and desktop widths on the deployed site. Check logs, backups, and error responses.

Keep the previous API and web build available for rollback. The migrations are additive; do not automatically reverse them. If a release must be rolled back, restore the prior app build first and assess database changes against a backup.

The live deployment, real-user testing, and shop interviews remain pending. See [discovery](discovery.md).
