# Architecture

StockPilot has two TypeScript apps and one PostgreSQL database. The web app calls a documented REST API; it never talks to the database. The API checks the active shop membership for each request.

## Repository map

```text
apps/api/src/
  app.ts                  Express composition and error handling
  server.ts               Process entry point
  shared/                 Environment, database transactions, sessions, HTTP errors, CSV
  db/                     Versioned SQL migration and development seed
  features/
    auth/                 Owner registration and login
    profile/              Personal details, avatar, verification and deactivation
    team/                 Staff invites and access
    products/             Catalog and product history
    inventory/            Immutable movements and stock rules
    orders/               Order state changes and price snapshots
    dashboard/            Summaries and CSV exports
  tests/                  Integration tests against PostgreSQL

apps/web/src/
  main.tsx                Browser entry point
  app/                   Session, workspace data, shell, dialogs
  api/                   Client and response types
  features/              Pages and forms by user task
  shared/                Small UI primitives and formatting
  styles/                Design tokens and responsive application rules
```

## Boundaries

- **Routes** parse requests and send responses. They do not implement stock transactions.
- **Services** own SQL and business rules. Inventory and order services share the movement insert helper, so every stock change produces the same ledger shape.
- **Shared code** contains only cross feature concerns: database connection and transaction, session loading, HTTP error handling, CSV formatting. A feature schema stays with its feature.
- **Web pages** receive data and semantic callbacks from `App`. Forms own local input state. The workspace hook fetches data; the app coordinates mutations and refreshes. This avoids a state framework for this first version.
- **Shared controls** wrap accessible dialog, select, calendar, pagination, and loading behavior. Feature forms reuse those controls and keep task-specific state local.

## Decisions and tradeoffs

1. **Ledger based stock:** quantity is the sum of immutable movements. This gives an audit trail and prevents silent edits. Summing movements costs more than reading a quantity column; the product lock and indexed movement history keep the first shop version simple. A later scale phase can add a transactionally maintained balance table.
2. **PostgreSQL transactions and row locks:** order completion locks the order and product rows, checks stock, writes movements, and updates status in one transaction. Retries read the final order state. This is more database specific than application only locking, but it handles concurrent staff requests correctly across API processes.
3. **Feature folders with thin HTTP routes:** each feature keeps its schema, route, and service close together. This adds a few files, but makes transaction rules and access checks easy to find and test. The web app follows the same feature boundaries without adding a large component library.

## Data safety

- The session cookie is HTTP only, same site, and secure in production. Active membership is loaded from the database on every API request, so deactivation takes effect immediately.
- Every shop query filters by `shop_id`. Orders, items, products, and movements also have shop scoped foreign keys where appropriate.
- Product SKUs are unique within a shop. Order items snapshot product name, SKU, and price in integer minor units. Currency decimal places follow the runtime's ISO 4217 formatting data, including zero-decimal and three-decimal currencies.
- Invite tokens are random, stored as hashes, expire after seven days, and can be accepted once.
- Profile photos are limited to 2 MB, decoded with a pixel limit, normalized to 256px WebP, and stored on the user row. Only an authenticated user can fetch their photo. Verification codes are HMAC hashed, expire after ten minutes, allow five attempts, and have a one minute resend delay. Password changes increment the account's session version, revoking older cookies. An email change also requires the current password before a code is sent to the new address. Account deactivation blocks all future sessions; shop records remain stored.
- Login and registration use database-backed, hashed IP and email attempt counters. Limits apply across API processes and stale counters are pruned. Deployment should pass the real client IP through a trusted proxy configuration; the app does not trust arbitrary forwarded headers.

## Verification

The integration suite tests simultaneous sales of one remaining unit, repeated completion and cancellation, price snapshots, shop isolation, staff deactivation and permission changes, duplicate SKUs, bounded list pages, authentication attempt limits, registration with additional currencies, and profile security flows. CI runs the migration, formatting check, type check, build, and integration tests against PostgreSQL. The database migration is versioned; the seed is development only.
