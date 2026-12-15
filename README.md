# StockPilot

**Know what’s on your shelves.**

Manage products, track stock changes, and handle orders in one workspace. Every stock change has a record—from deliveries and sales to returns, damage, and corrections.

[CI checks](https://github.com/engmaryamameen/StockPilot/actions/workflows/checks.yml) · [MIT license](LICENSE)

**Guides:** [Run locally](#run-locally) · [The shop workflow](#the-shop-workflow) · [Architecture](docs/architecture.md) · [API reference](docs/api.md) · [Deployment](docs/deployment.md)

![StockPilot social preview showing the product, stock, and order workflow](docs/assets/stockpilot-social-preview.png)

## The shop workflow

Add a product and record its opening or received stock. Create an order draft when a customer is ready; completing it checks availability and records the sale. The dashboard then shows sales, order status, and stock activity for the selected period.

```mermaid
flowchart LR
    A[Add product] --> B[Record stock received]
    A --> C[Create order draft]
    B --> D[(Stock movements)]
    C --> E[Complete order]
    E -->|records sale movement| D
    D --> F[Available stock and low-stock alerts]
    E --> G[Sales and order status]
```

Owners can export product and order lists as CSV and invite staff with specific permissions. The workspace adapts to phone, tablet, and desktop screens.

## Run locally

From the repository root, use **Node.js 22+**, npm, and Docker. The included Compose database uses PostgreSQL 16; `.env.example` already points to its local port.

```bash
cp .env.example .env
docker compose up -d db
npm ci
npm run db:migrate -w @stockpilot/api
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and create a shop. The web app forwards `/api` requests to the API on port 4000.

**Optional sample data:** Run `npm run db:seed -w @stockpilot/api`, then sign in with `demo@stockpilot.local` / `demo-password-123`. These are local sample-data credentials. Invitations use shareable links by default in local development; [deployment](docs/deployment.md) explains SMTP setup for email delivery.

## Rules behind the numbers

- **Stock has a history.** Available quantity is calculated from recorded movements. Corrections add a movement instead of rewriting earlier ones.
- **Completing a sale is atomic.** The API locks the relevant rows, checks stock, completes the order, and records sale movements in one transaction. Retrying an already completed order does not deduct stock twice.
- **Past orders keep their details.** Order items retain the product name, SKU, and price recorded at the time, even if the product changes later.
- **Access follows the current shop and permissions.** The server scopes data to the shop and checks staff permissions for each protected action.

See the [architecture notes](docs/architecture.md) for the data model and transaction boundaries, and the [API reference](docs/api.md) for endpoints and request shapes.

## Project layout

```text
apps/web/   React, TypeScript, Vite; pages and feature UI
apps/api/   Express, TypeScript; routes, services, and migrations
docs/       Architecture, API, deployment, and discovery notes
```

The two apps are organized by feature. Shared code covers session loading, database access, and reusable controls.

## Verification

Start PostgreSQL and set `DATABASE_URL` in `.env` before running the API tests. The tests create isolated shops.

```bash
npm run format:check
npm run typecheck
npm run build
npm test
```

GitHub Actions runs these checks on pull requests. [CONTRIBUTING.md](CONTRIBUTING.md) describes the branch and review workflow.

## Deployment and documentation

The [deployment guide](docs/deployment.md) covers hosting, HTTPS, SMTP, migrations, and release checks. The [discovery notes](docs/discovery.md) hold the research plan.

## Video walkthrough

[▶ Watch the StockPilot demo (2:17)](https://engmaryamameen.github.io/StockPilot/watch-demo.html) — a tour of the product, stock, order, team, and mobile flows.

## Project status and license

StockPilot is a portfolio project for a general small shop. It is available under the [MIT license](LICENSE).
