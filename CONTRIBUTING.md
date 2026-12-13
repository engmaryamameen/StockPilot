# Contributing to StockPilot

Thanks for helping improve StockPilot. The initial audience is a general small shop; workflows are still awaiting interviews with owners and staff. For product changes, describe the shop task they improve and avoid claiming real-user validation that has not happened.

## Make a change

1. Open an issue or describe the problem in your pull request.
2. Create a clearly named branch from current `main`, such as `fix/order-search` or `feature/stock-filter`.
3. Keep changes focused. Follow the existing feature folders and reuse shared controls where they fit.
4. Run `npm run format:check`, `npm run typecheck`, `npm run build`, and `npm test` with a local PostgreSQL database.
5. Open a pull request into `main` with the behavior changed, verification results, and any remaining limitations. Wait for required checks before merging.

Do not commit credentials, real customer data, or local screenshots and design files. Use fictional data in examples and tests. See [docs/architecture.md](docs/architecture.md) for code boundaries and [docs/discovery.md](docs/discovery.md) for unfinished research and release work.
