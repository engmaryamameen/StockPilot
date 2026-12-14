# API reference

All request and response bodies are JSON unless otherwise noted. Errors return `{ "error": "..." }`. The browser uses cookie-based sessions, and shop membership and staff permissions are checked on each request.

| Method           | Path                                                        | Purpose                                             |
| ---------------- | ----------------------------------------------------------- | --------------------------------------------------- |
| POST             | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Session and shop creation                           |
| GET              | `/api/me`                                                   | Current active membership                           |
| GET, PATCH       | `/api/profile`                                              | Read or edit personal details                       |
| GET, PUT, DELETE | `/api/profile/avatar`                                       | Private photo; PUT accepts JPEG, PNG, or WebP bytes |
| POST             | `/api/profile/verification`                                 | Email a password or email-change code               |
| POST             | `/api/profile/password`, `/api/profile/email`               | Confirm a verified change                           |
| POST             | `/api/profile/deactivate`                                   | Deactivate the account and revoke sessions          |
| GET, POST        | `/api/products`                                             | Search, list, and create products                   |
| PATCH            | `/api/products/:id`                                         | Edit a product                                      |
| POST             | `/api/products/:id/archive`                                 | Archive a product                                   |
| GET              | `/api/products/:id/history`                                 | Product movement history                            |
| POST             | `/api/stock`                                                | Receive, sell, return, damage, or correct stock     |
| GET, POST        | `/api/orders`                                               | List and create draft orders                        |
| GET              | `/api/orders/:id`                                           | Order with item snapshots                           |
| POST             | `/api/orders/:id/complete`, `/api/orders/:id/cancel`        | Idempotent state changes                            |
| GET              | `/api/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD`              | Activity and date-range summary                     |
| GET              | `/api/export/products.csv`, `/api/export/orders.csv`        | Owner-only CSV downloads                            |
| GET, POST        | `/api/staff`, `/api/invitations`                            | Owner-only team and invitation management           |
| GET              | `/api/staff/:id/avatar`                                     | Owner-only team profile photo                       |
| POST             | `/api/invitations/accept`                                   | Create a staff account                              |
| PATCH            | `/api/staff/:id`                                            | Owner changes staff status or permissions           |

For `POST /api/products`, send `name`, `sku`, `category`, `priceMinor`, `costMinor`, `reorderThreshold`, and optional `barcode`. For `POST /api/stock`, send `productId`, `kind`, `quantity`, `reason`, and `direction` for a correction. For `POST /api/orders`, send `customerName` and `items: [{productId, quantity}]`.

`GET /api/products` and `GET /api/orders` accept `page` (starting at 1) and `pageSize` (1–100, default 20). They return `{ items, total, page, pageSize }`. Both accept `search`, `sortBy`, and `sortDirection` (`asc` or `desc`). Product sort fields are `created`, `name`, `sku`, `category`, `price`, `quantity`, and `status`; order fields are `created`, `reference`, `customer`, `date`, `total`, and `status`. Products also accept `archived=true`. Authentication endpoints return HTTP 429 with `Retry-After` after repeated attempts. The dashboard accepts an optional IANA `timeZone`; API clients that omit it use UTC.
