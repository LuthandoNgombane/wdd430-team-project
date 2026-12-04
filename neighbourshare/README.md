# NeighbourShare application

See the [project README](../README.md) for the live application, demo walkthrough, local setup, deployment, API routes, and verification commands.

## Database notes

- The schema includes members, listings, borrow requests, a neighbourhood lookup table, and a migration ledger. Migrations run inside a transaction and preserve existing data.
- The [neighbourhood seed list](db/neighborhoods.json) provides the choices for forms and filters.
- Borrow dates are inclusive. A pending request is shown as expired once its start date has passed. This display status is calculated rather than stored.
- Server-side code accesses PostgreSQL through `getDb` and `withTransaction` in `lib/db.ts`. Use parameterised queries and use the transaction client for each query within that transaction.
- `npm run test:db` verifies the migration and seed against an isolated PGlite database, including repeatability and schema constraints.
