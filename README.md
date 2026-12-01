# SeatLab

[English](README.md) | [فارسی](README.fa.md)

## The last seat should belong to one person.

SeatLab is a workshop booking system built around a deceptively small problem: reserve a seat, even when requests arrive together, a response disappears, or a session expires halfway through the interaction.

This full-stack engineering case study brings together **NestJS, Next.js, PostgreSQL, Drizzle ORM, and TypeScript**. The interesting part lives behind the reservation button: a conditional inventory update, a durable request receipt, and an authenticated identity, all with explicit failure behavior.

[Run locally](docs/setup.md) | [Explore the architecture](docs/architecture/README.md) | [Review the decisions](docs/architecture/decisions/README.md) | [Try the API](docs/postman/README.md)

## Contents

- [What SeatLab does](#what-seatlab-does)
- [The engineering behind a reservation](#the-engineering-behind-a-reservation)
- [Technology](#technology)
- [Run locally](#run-locally)
- [Repository map](#repository-map)
- [Quality and verification](#quality-and-verification)
- [Scope and tradeoffs](#scope-and-tradeoffs)
- [Documentation](#documentation)

## What SeatLab does

- Browse workshops and view current availability through a server-rendered interface.
- Sign in with a development account and a revocable, server-side session.
- Reserve between one and ten seats with server validation and database constraints.
- Recover the result of an interrupted reservation using the original request key.
- Reject a changed request that attempts to reuse an existing key.
- Sign out and invalidate the session stored in PostgreSQL.

The interface is English. Project documentation is available in English and Persian through the language links above.

## The engineering behind a reservation

| Situation                                         | Expected behavior                                                             | Where to inspect                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Two customers compete for the last seat           | One reservation succeeds; the other receives a capacity conflict              | [Atomic inventory update](apps/api/src/reservations/create-reservation.ts) |
| The same request arrives twice                    | Both calls resolve to the same stored receipt, without consuming another seat | [Request claim and replay](apps/api/src/reservations/request-receipt.ts)   |
| A timeout hides a successful response             | The browser retains the request key and retries the same logical operation    | [Reservation intent](apps/web/src/features/reservations/intent-storage.ts) |
| A request key is reused with a different quantity | The API returns `409 IDEMPOTENCY_KEY_REUSED`                                  | [Reservation contract](docs/api-contract.md)                               |
| An insert fails after inventory was reduced       | The transaction rolls back the inventory change and the request claim         | [Transaction boundary](apps/api/src/reservations/reservations.service.ts)  |
| A copied cookie is used after sign-out            | The deleted server session can no longer authenticate a new request           | [Session store](apps/api/src/auth/session-store.ts)                        |
| A browser submits from an untrusted origin        | The write is rejected before the reservation is created                       | [Security controls](SECURITY.md)                                           |

Correctness comes from PostgreSQL constraints and transactions. A disabled button improves the interaction; it is not the inventory lock.

## Technology

| Area                  | Choice                                          | Purpose                                                                 |
| --------------------- | ----------------------------------------------- | ----------------------------------------------------------------------- |
| Runtime and workspace | Node.js 26.13.0, pnpm 12.18.0                   | Reproducible tools and two application packages                         |
| API                   | NestJS 12, TypeScript, Zod, RxJS                | Feature modules, dependency injection, runtime validation               |
| Web                   | Next.js 16.4.6, React 19.3                      | App Router, Server Components, Server Actions                           |
| UI                    | Tailwind CSS 4.3, shadcn/ui, React Hook Form    | Accessible controls and focused client components                       |
| Persistence           | PostgreSQL 18.7, Drizzle ORM and Kit 1.0.0-rc.5 | SQL-oriented queries, reviewed migrations, UUIDv7 identifiers           |
| Verification          | Vitest, Supertest, Playwright, Postman, k6      | Unit contracts, HTTP integration tests, manual API checks, smoke checks |
| Delivery              | Docker Compose, Husky, GitHub Actions           | Local infrastructure, commit checks, repeatable CI                      |

Exact dependency versions are recorded in [pnpm-lock.yaml](pnpm-lock.yaml). Drizzle is deliberately pinned to a release candidate; upgrades need migration review and the same verification gates as application changes.

## Run locally

The supported development path runs PostgreSQL in Docker and the application processes on the host for fast reload. Install Node.js 26.13.0, Git, and Docker with Compose, then run these commands from the checked-out repository:

```sh
npm install --global pnpm@12.18.0
pnpm install --frozen-lockfile
pnpm setup:local
pnpm db:setup
```

The commands are the same in PowerShell and a Linux shell. `setup:local` creates private environment files with unique credentials and refuses to overwrite existing files. `db:setup` starts PostgreSQL, prepares roles, applies migrations, seeds local data, and grants runtime access. The [Windows and Linux setup guide](docs/setup.md) explains each step and covers troubleshooting.

After setup, start the API and web application in separate terminals at the repository root:

```sh
pnpm dev:api
```

```sh
pnpm dev:web
```

| Service           | Local address                      |
| ----------------- | ---------------------------------- |
| Web application   | <http://127.0.0.1:3000>            |
| Workshop catalog  | <http://127.0.0.1:3000/workshops>  |
| Web-to-API status | <http://127.0.0.1:3000/status>     |
| API health        | <http://127.0.0.1:3001/api/health> |

Use `127.0.0.1` consistently. Switching to `localhost` changes the cookie host and the configured origin. Development passwords are generated or supplied locally; no account password or session token is shipped in the repository.

## Repository map

| Path                                             | Responsibility                                                                    |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| [apps/api](apps/api/README.md)                   | Workshop catalog, reservation transactions, authentication, database access       |
| [apps/web](apps/web/README.md)                   | English booking UI, server-side API access, forms and recovery states             |
| [infra/postgres](infra/postgres/README.md)       | Database bootstrap, runtime grants, maintenance queries, isolated SQL experiments |
| [docs/architecture](docs/architecture/README.md) | System boundaries, data model, and decision records                               |
| [docs/postman](docs/postman/README.md)           | A current API collection and an empty local environment template                  |
| [tests/performance](tests/performance)           | A bounded health smoke check                                                      |
| [.github/workflows](.github/workflows)           | Automated quality and integration checks                                          |

## Quality and verification

```sh
pnpm verify
pnpm test:e2e
pnpm build
```

`verify` checks formatting, lint rules, types, unit contracts, and repository consistency. The HTTP integration suite requires the prepared local PostgreSQL database. It exercises competing requests, replay, changed payloads, rollback, session expiry, revocation, cross-origin rejection, and sign-in throttling. Test fixtures create their own data and remove it when finished.

Husky provides local feedback before code is committed or pushed. GitHub Actions remains the shared quality gate: local hooks can be skipped by Git clients and are not an access-control boundary. See the [Git workflow](docs/git-workflow.md) and the [verification record](docs/verification.md) for the checks performed and their limits.

## Scope and tradeoffs

SeatLab is a compact **modular monolith** with a separate Next.js frontend. Reservation data and its idempotency receipt share one PostgreSQL transaction. That boundary keeps the central guarantee visible and testable.

The current release is a local case study with seeded accounts. Sign-in throttling is process-local, the catalog returns at most 20 workshops, and there is no public registration, password recovery, payment provider, cancellation workflow, or administrative interface. The health route reports process liveness, not a complete readiness assessment.

Distributed messaging, outbox/inbox processing, payment sagas, Redis caching, and full-text search are possible extensions, not implemented capabilities. See [future directions](docs/future-directions.md) and [deployment considerations](docs/deployment.md).

## Documentation

- [Documentation index](docs/README.md)
- [Architecture and data model](docs/architecture/README.md)
- [Architecture decision records](docs/architecture/decisions/README.md)
- [HTTP API contract](docs/api-contract.md)
- [Security model and reporting](SECURITY.md)
- [Windows and Linux setup](docs/setup.md)
- [Git workflow and quality gates](docs/git-workflow.md)
- [Verification record](docs/verification.md)
- [Third-party notices](docs/THIRD-PARTY-NOTICES.md)

Maintained by [Omid Rouhani](https://github.com/omid-rouhani).
