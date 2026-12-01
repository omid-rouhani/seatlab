# API tests

The integration suites send real HTTP requests to Nest applications backed by PostgreSQL. The runtime connects with restricted application credentials; fixtures use a separate owner connection and clean up only rows they created.

## Run

After the root development setup:

```sh
pnpm --filter api test
pnpm --filter api test:e2e
```

The second command reads the API's `.env`, `.env.migration` and `.env.auth-seed`. Use a local development or dedicated test database. Fixtures and failure injection are not appropriate for a shared production database.

## Coverage by behavior

| Area                    | Assertions                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| Health and catalog      | HTTP contract, bounded catalog, valid/missing/invalid workshop IDs                              |
| Reservation concurrency | Two API instances, one available seat, 20 independent requests                                  |
| Duplicate retry         | 20 concurrent uses of one scoped key return one committed reservation                           |
| Request identity        | Actor isolation, UUID normalization, changed quantity/workshop rejection                        |
| Domain outcomes         | Missing and sold-out receipts replay consistently, including after restocking                   |
| Rollback                | Lock timeout and injected insert failure leave no partial inventory or receipt                  |
| Sessions                | Token hashing, HttpOnly cookie, expiry, disabled account, sign-out and revoked-cookie rejection |
| Session activity        | Out-of-order touches do not regress activity and late touches do not resurrect revoked sessions |
| Browser boundary        | Hostile origin and login CSRF rejection before mutation/credential verification                 |
| Throttling              | Account and observed-IP limits run before password verification                                 |
| Error redaction         | Driver credentials and SQL details never enter HTTP errors or logs                              |

## Test design

`reservations/harness.ts` runs two independent API instances against the same database. This catches code that would appear correct only because one process serialized its own requests. `auth/auth-harness.ts` creates an isolated account and fresh in-memory limiter per case.

Fixtures use generated IDs and scoped cleanup rather than truncating shared tables. The reservation failure test installs a temporary trigger for its own workshop and removes it in `finally`. Expiry tests change timestamps on isolated rows, avoiding long wall-clock waits.

The filter unit tests deliberately use a fake credential marker and inspect emitted bodies/log calls. Cookie assertions avoid printing live secrets when they fail.

These tests verify functional correctness and concurrency invariants. They are not load tests or published latency benchmarks. See the repository's performance checks for a separate smoke-test workflow.
