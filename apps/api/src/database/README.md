# Database boundary

Drizzle provides typed, parameterized SQL over `pg`. PostgreSQL constraints and transactions enforce the business invariants independently of TypeScript and HTTP validation.

## Tables

| Table                      | Invariant or lookup                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `app.workshops`            | Positive capacity; availability between zero and capacity; unique slug                  |
| `app.idempotency_requests` | Unique actor/operation/key; response status and JSON stored together                    |
| `app.reservations`         | One reservation per request; quantity from 1 to 10; valid actor and workshop references |
| `app.users`                | Unique normalized email; enabled accounts require a password hash                       |
| `app.auth_sessions`        | Unique token digest; expiry after creation; sessions reference existing users           |

PostgreSQL 18 generates record IDs using `uuidv7()`. A UUID is an identifier, not a secret or an authorization boundary. Foreign keys protect references; `NOT NULL` complements `CHECK`, because a check expression evaluating to `NULL` does not fail.

## Connection lifecycle

`DatabaseModule` validates configuration before creating the pool. The runtime pool has a maximum of five connections, a two-second connection timeout, a 30-second idle timeout and a three-second statement timeout. The reservation transaction separately bounds lock waiting to 750 ms with `SET LOCAL`.

The runtime uses `seatlab_app`, not the migration owner. Queries explicitly identify the `app` schema; the role search path is restricted to `pg_catalog`. Connection logging is disabled because SQL parameters may contain credentials or session digests. Unknown driver errors are converted to a generic HTTP response and a constant log message.

Five connections are a local default, not a universal performance target. Budget the pool against total API replicas, maintenance tools, database limits and measured query latency before deployment.

## JSON and indexes

The receipt stores the exact API response in JSONB. Its lookup uses the unique actor/operation/key index, not a JSON containment query. Session metadata uses JSONB for optional native-authentication metadata; it is not an authorization source.

`$type<T>()` affects compile-time TypeScript types and does not validate stored JSON. Receipt replay therefore runs the JSON through its Zod response schema. A GIN index would add write and storage costs without helping either current lookup, so none is created speculatively.

Explicit indexes cover reservation workshop/actor foreign-key lookups and session user/expiry access. Primary and unique constraints supply their own indexes. Inspect real plans before adding duplicate indexes.

## Schema changes

From the repository root:

```sh
pnpm --filter api exec drizzle-kit generate --name describe_change
pnpm --filter api db:migrate
```

Edit the TypeScript schema first, generate using the pinned official CLI, review SQL and snapshot changes, and test against a fresh database. Applied migrations remain immutable. A database reset or `drizzle-kit push` is not the migration workflow for shared environments.

Runtime grants are explicit and reviewed alongside the feature that needs them. [Database operations](../../../../infra/postgres/README.md) explains bootstrap, migration, seed and grant order.

## Error handling

`DatabaseExceptionFilter` preserves known HTTP exceptions. It classifies PostgreSQL errors through a bounded cause chain: `55P03`, `57014`, `40001` and `40P01` produce a retryable `503`. Other errors return a generic `500` without SQL, parameters or driver detail. The filter's unit tests exercise this redaction contract.

[PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) · [PostgreSQL indexes](https://www.postgresql.org/docs/18/indexes.html) · [Drizzle migrations](https://orm.drizzle.team/docs/migrations)
