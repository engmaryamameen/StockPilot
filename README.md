# StockPilot

![StockPilot: products, stock, and orders in one small-shop workspace](docs/assets/stockpilot-social-preview.png)

**Know what's on your shelves.** StockPilot keeps a small shop's products, stock movements, and orders in one place. Every quantity has a history: a receipt, sale, return, damage report, or correction.

[![Checks](https://github.com/engmaryamameen/StockPilot/actions/workflows/checks.yml/badge.svg)](https://github.com/engmaryamameen/StockPilot/actions/workflows/checks.yml) [![Verify](https://github.com/engmaryamameen/StockPilot/actions/workflows/verify.yml/badge.svg)](https://github.com/engmaryamameen/StockPilot/actions/workflows/verify.yml)

This is a **working portfolio build**, aimed at one general small shop. Shop interviews, real-user testing, and a hosted demo are [still pending](docs/discovery.md).

## The shop workflow

```mermaid
flowchart LR
    A[Add a product] --> B[Receive stock]
    B --> C[Create an order draft]
    C --> D[Complete the order]
    B --> E[(Stock ledger)]
    D -->|writes a sale movement| E
    E --> F[Available stock and reorder alerts]
    D --> G[Sales dashboard]
```

The dashboard brings sales, order status, stock movement, and recent activity together for a selected date range. Owners can export products and orders as CSV and invite staff with specific product, stock, order, or dashboard permissions. The interface works on phones, tablets, and desktops.

### Rules behind the numbers

- **Stock is a ledger.** A product's available quantity is calculated from immutable movements; it is never silently overwritten.
- **A sale is one transaction.** Completing an order locks the relevant rows, checks availability, updates the order, and records sale movements together. Retrying a completed order cannot deduct stock again.
- **Old orders keep their meaning.** Each item stores the name, SKU, and price at the time of sale, even if the product changes later.
- **Access is checked on the server.** Queries are scoped to the shop, and staff actions are checked against their current permissions.

The [architecture notes](docs/architecture.md) explain these choices and their tradeoffs. The [API reference](docs/api.md) lists the endpoints and request shapes.

## Run it locally

You need **Node.js 22+**, npm, and Docker or a local PostgreSQL 16 server.

```bash
cp .env.example .env
docker compose up -d db
npm ci
npm run db:migrate -w @stockpilot/api
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and create a shop. Vite sends `/api` requests to the local API on port 4000.

For fictional sample data, run `npm run db:seed -w @stockpilot/api` and sign in with `demo@stockpilot.local` / `demo-password-123`. The seed cannot run in production. Local invitations use shareable links by default; set `MAIL_PROVIDER=smtp`, `MAIL_FROM_ADDRESS`, and the `SMTP_*` variables in `.env` to send email.

## Project layout

```text
apps/web/   React, TypeScript, Vite; pages and feature-specific UI
apps/api/   Express, TypeScript; routes, validation, services, migrations
docs/       Architecture, API, deployment, and discovery notes
```

The web and API are organized by feature. Shared code holds cross-cutting concerns, including session loading, database transactions, and reusable controls, without moving feature rules into a general-purpose layer.

## Verification

```bash
npm run format:check
npm run typecheck
npm run build
npm test
```

API tests require PostgreSQL and the `DATABASE_URL` in `.env`; they create isolated test shops. GitHub Actions runs formatting, types, build, and integration tests on pull requests. See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch and PR workflow.

## Deployment and project status

The [deployment handoff](docs/deployment.md) covers PostgreSQL, HTTPS, SMTP, migrations, and release checks. There is **no hosted demo yet**. The two shop interviews and real-user tests in the [discovery notes](docs/discovery.md) remain open; local and automated checks do not replace them.

## License

MIT — see [LICENSE](LICENSE).
