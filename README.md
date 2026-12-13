# StockPilot

StockPilot is a responsive stock and order app for one small shop with an owner and staff accounts. This repository is a working first build for a **general small shop**. Its workflow assumptions still need validation with two shop owners or staff members before a release.

## Run locally

Requirements: Node.js 22+, npm, Docker (or PostgreSQL 16).

```bash
cp .env.example .env
docker compose up -d db
npm install
npm run db:migrate -w @stockpilot/api
npm run dev
```

Open http://localhost:5173. Create a shop and owner account. The API runs at http://localhost:4000 and Vite proxies `/api` to it. Add products, receive stock, create an order, and complete it. To invite staff, open **Team**, enter their email, and choose their permissions. Existing staff permissions can also be changed there. With `MAIL_PROVIDER=smtp` and the SMTP settings in `.env`, StockPilot sends a branded invitation email. With `MAIL_PROVIDER=link`, it copies a link for local sharing.

Optional fictional sample data: `npm run db:seed -w @stockpilot/api`, then sign in as `demo@stockpilot.local` with `demo-password-123`. The seed refuses to run with `NODE_ENV=production`.

For a production deployment, serve the built web assets from a static host with `/api` reverse proxied to the API. Set `DATABASE_URL`, a random `JWT_SECRET` of at least 32 characters, the public HTTPS `WEB_ORIGIN`, `PORT`, `NODE_ENV=production`, `MAIL_PROVIDER=smtp`, `MAIL_FROM_ADDRESS`, and the `SMTP_*` settings. Use HTTPS so the session cookie is secure. Run the compiled migration before starting the API. See the [deployment handoff](docs/deployment.md). This repository does not include hosted infrastructure or a live demo link yet.

## Checks

```bash
npm run typecheck
npm run build
npm test
```

The test suite needs PostgreSQL and the `DATABASE_URL` from `.env`. It creates isolated test shops and verifies competing sales, repeated completion and cancellation, and shop access. Do not point tests at a production database.
Pull requests run formatting, type checks, a production build, and integration tests against PostgreSQL in GitHub Actions. Changes should be made on a branch from `main` and reviewed in a pull request before merging.

## Architecture

```
Browser (React + TypeScript) -> REST API (Express + TypeScript) -> PostgreSQL
```

The web app uses cookie based sessions. The API reloads active shop membership and permissions on **every request**; deactivating staff or changing grants takes effect immediately, including for existing sessions. The owner has full access. Staff grants cover overview, product viewing and management, stock history and recording, and order viewing and management. CSV exports and team management remain owner only. New invitations default to read access; existing staff retain their previous access after migration until an owner changes it. Every product, order, order item, and movement belongs to a shop. Product SKUs are unique per shop. Prices are stored as integer minor units, and order items snapshot names, SKUs, and prices so old orders do not change when products are edited or archived.

The API and web app are organized by feature. API routes handle HTTP, schemas validate input, and services own database queries and business rules. The web app separates pages, forms, API types, shared UI, and the workspace shell. See [architecture](docs/architecture.md) for the boundaries and tradeoffs.

Stock is the sum of immutable `inventory_movements`; there is no editable quantity column. The API locks product rows while recording a movement or completing an order. Order completion and cancellation lock the order row and write movements within one database transaction. A retry sees the final order state and does not write movements again. This also ensures only one of two competing sales for the last item succeeds.

The dashboard defaults to the viewer's local last 30 days. Its date range and chart buckets use the same time zone as the browser, so a sale near midnight appears on the expected local day. API clients that omit `timeZone` use UTC.

## API outline

All request and response bodies are JSON unless otherwise noted. Error responses have `{ "error": "..." }`.

| Method           | Path                                                        | Purpose                                         |
| ---------------- | ----------------------------------------------------------- | ----------------------------------------------- |
| POST             | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Session and shop creation                       |
| GET              | `/api/me`                                                   | Current active membership                       |
| GET, PATCH       | `/api/profile`                                              | Read or edit personal details                   |
| GET, PUT, DELETE | `/api/profile/avatar`                                       | Private photo; PUT accepts JPEG/PNG/WebP bytes  |
| POST             | `/api/profile/verification`                                 | Email a password or email-change code           |
| POST             | `/api/profile/password`, `/api/profile/email`               | Confirm a verified change                       |
| POST             | `/api/profile/deactivate`                                   | Deactivate account and revoke sessions          |
| GET, POST        | `/api/products`                                             | Search/list and create products                 |
| PATCH            | `/api/products/:id`                                         | Edit a product                                  |
| POST             | `/api/products/:id/archive`                                 | Archive a product                               |
| GET              | `/api/products/:id/history`                                 | Movement history                                |
| POST             | `/api/stock`                                                | Receive, sell, return, damage, or correct stock |
| GET, POST        | `/api/orders`                                               | List and create draft orders                    |
| GET              | `/api/orders/:id`                                           | Order with item snapshots                       |
| POST             | `/api/orders/:id/complete`, `/api/orders/:id/cancel`        | Idempotent state changes                        |
| GET              | `/api/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD`              | Recent activity and date range summary          |
| GET              | `/api/export/products.csv`, `/api/export/orders.csv`        | Owner only CSV downloads                        |
| GET, POST        | `/api/staff`, `/api/invitations`                            | Owner only team and invite management           |
| POST             | `/api/invitations/accept`                                   | Create a staff account                          |
| PATCH            | `/api/staff/:id`                                            | Owner changes staff status or permissions       |

For `POST /api/products`, send `name`, `sku`, `category`, `priceMinor`, `costMinor`, `reorderThreshold`, and optional `barcode`. For `POST /api/stock`, send `productId`, `kind`, `quantity`, `reason`, and `direction` for a correction. For `POST /api/orders`, send `customerName` and `items: [{productId, quantity}]`.

`GET /api/products` and `GET /api/orders` accept `page` (starting at 1) and `pageSize` (1–100, default 20). They return `{ items, total, page, pageSize }`. Products also accept `search` and `archived=true`. Authentication endpoints return HTTP 429 with `Retry-After` after repeated attempts.

## Demo path

1. Register an owner and a shop with any currency in the searchable currency list. Prices are stored in that currency's smallest standard unit.
2. Add a product, then use **Record stock** to receive a quantity with a supplier note.
3. Create a draft order with one or more items and complete it. Note its reference.
4. Open the product history. The sale shows the order reference, actor, reason, date, and delta.
5. View the low stock alert, then export products CSV for purchasing.

## Release work still needed

See [discovery notes](docs/discovery.md). Complete two real workflow interviews, test the five journeys with at least two people on phones and laptops, document feedback and changes, deploy the API/web/database, and capture a walkthrough and case study. This repository does not claim those activities have happened.
