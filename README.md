# StockPilot

**Know what's on your shelves.** StockPilot brings products, stock changes, orders, and low-stock alerts into one responsive workspace for a small shop.

[![Checks](https://github.com/engmaryamameen/StockPilot/actions/workflows/checks.yml/badge.svg)](https://github.com/engmaryamameen/StockPilot/actions/workflows/checks.yml) [![Verify](https://github.com/engmaryamameen/StockPilot/actions/workflows/verify.yml/badge.svg)](https://github.com/engmaryamameen/StockPilot/actions/workflows/verify.yml)

**Project stage:** working first build. The workflows have been checked locally, but shop interviews, real-user testing, and a hosted demo are still pending. [See the release evidence](docs/discovery.md).

## What it helps you do

| For the shop                   | In StockPilot                                                                                                          |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Know what is available         | Search products by name, SKU, or barcode; see current stock and reorder alerts.                                        |
| Explain every stock change     | Record receipts, returns, damage, sales, and corrections in an immutable movement history.                             |
| Keep orders connected to stock | Create drafts, complete or cancel orders, and retain the product name, SKU, and price from the sale.                   |
| Work with a team               | Invite staff by email and grant only the product, stock, order, or overview access they need.                          |
| Review the day                 | See sales, order status, stock movement, and recent activity in a date-aware dashboard; export product and order CSVs. |

The interface adapts to phones, tablets, and desktops. Shop owners manage the workspace; staff see actions allowed by their permissions. The first version supports one shop per workspace and currencies from the searchable ISO currency list.

## Quick start

You need **Node.js 22+**, npm, and **Docker** or a local PostgreSQL 16 server.

```bash
cp .env.example .env
docker compose up -d db
npm ci
npm run db:migrate -w @stockpilot/api
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and create a shop. The web app uses the local API at `http://localhost:4000` through Vite's `/api` proxy.

To explore with fictional sample data, run `npm run db:seed -w @stockpilot/api`, then sign in with `demo@stockpilot.local` / `demo-password-123`. The seed cannot run in production.

For local staff invitations, the example environment uses `MAIL_PROVIDER=link`, which supplies a shareable link. To send actual emails, set `MAIL_PROVIDER=smtp`, `MAIL_FROM_ADDRESS`, and the `SMTP_*` values in `.env`.

### A five-minute walkthrough

1. Create a shop and add a product with a SKU, price, and reorder level.
2. Record a supplier receipt and see the new quantity in the product history.
3. Create a draft order, then complete it. The sale writes a linked stock movement.
4. Open the dashboard to review the sale and any low-stock alert.
5. Invite a staff member from **Team** with restricted access and check what they can see.

## How it is built

```text
React + TypeScript + Vite  →  Express + TypeScript API  →  PostgreSQL
```

The API organizes routes, validation, and business rules by feature. Inventory is calculated from immutable movements. Completing an order locks the relevant rows and writes the order state and stock changes in one transaction; retries do not duplicate movements. Shop-scoped queries and permission checks run on the server. The dashboard uses the viewer's local time zone for date ranges and charts.

The code is split into [`apps/web`](apps/web) and [`apps/api`](apps/api). Read the [architecture notes](docs/architecture.md) for the boundaries and tradeoffs, or the [API reference](docs/api.md) for endpoints and request shapes.

## Checks and contributions

```bash
npm run format:check
npm run typecheck
npm run build
npm test
```

The tests need PostgreSQL and the `DATABASE_URL` from `.env`; they create isolated test shops. Do not run them against a production database. GitHub Actions repeats formatting, type checks, build, and integration tests on pull requests. See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch and PR workflow.

## Deployment and current limits

The [deployment handoff](docs/deployment.md) covers the production build, migrations, HTTPS, SMTP, and release checks. There is **no live demo or hosted service yet**. The [discovery and release evidence](docs/discovery.md) tracks the two pending shop interviews and real-user tests; the app should not be presented as research validated or production ready until that work is complete.

## License

MIT — see [LICENSE](LICENSE).
