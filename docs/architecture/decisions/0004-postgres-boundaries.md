# ADR 0004: Make database invariants and privileges explicit

Status: Accepted

## Context

Input validation protects the HTTP boundary, but data can also be written by scripts, migrations, future code paths, and concurrent requests. Giving the running API ownership of every object would also make an application mistake more damaging than necessary.

## Decision

Use PostgreSQL 18 with an `app` schema and separate administration, migration, and runtime identities.

| Role               | Purpose                                      | Boundary                                                              |
| ------------------ | -------------------------------------------- | --------------------------------------------------------------------- |
| `postgres`         | Local bootstrap and reviewed grants          | Used by administrative setup, not by the running API                  |
| `seatlab_migrator` | Own application objects and apply migrations | Available to maintenance commands, not the web application            |
| `seatlab_app`      | Execute the API's current queries            | Explicit table and column privileges; no schema creation or ownership |

Schema `USAGE` permits object lookup in the namespace. It does not grant table access. Runtime table and column grants are reviewed alongside the feature that needs them rather than automatically granting access to every future table.

The runtime role can read workshop data and update only `available`; it cannot update capacity or create a workshop. It can insert reservations and request receipts, then update only the receipt result columns. Session writes are limited to the store's required operations. Reading password hashes is confined by the application's authentication query and the selected database columns; the runtime role is not a per-user row-security boundary.

Use relational columns for durable facts and `CHECK`, `UNIQUE`, and foreign-key constraints for their basic validity. The inventory transaction remains responsible for coordinating related writes; a row check alone cannot enforce the entire booking workflow.

Use database-generated UUIDv7 primary keys. PostgreSQL 18 provides `uuidv7()` directly. PostgreSQL 17 has no equivalent built-in generator; downgrading the image requires an explicit alternative and migration review. Time-ordered identifiers are not secret and do not establish access rights.

Use JSONB only for the response receipt and optional session metadata. Its shape can evolve without turning inventory or identity into untyped documents. Persisted response JSON is validated again before replay.

## Query and migration policy

- Express user values through Drizzle parameters; never build raw SQL strings from request text.
- Select the columns needed by the response or internal operation.
- Use `RETURNING` for inserted, updated or deleted identifiers when the operation's result is needed immediately.
- Add indexes for known lookup and maintenance paths, then inspect their query plans on representative data.
- Generate and review SQL migrations, commit their snapshots, and apply them through the migration identity.
- Keep migration credentials and runtime credentials in different local files and process environments.

`RETURNING` used here is supported by PostgreSQL 17 as well as 18. The project's dependency on 18 is principally the native UUIDv7 generator, not basic `INSERT`, `UPDATE`, or `DELETE ... RETURNING` support. Porting the query layer to MySQL would require reviewing dialect-specific features rather than changing only the connection URL.

## Consequences

- Invalid row states are rejected even when a writer bypasses the HTTP schema.
- A runtime SQL error cannot silently escalate into object creation through the normal API role.
- New features may require a migration and a separately reviewed grant change.
- The application still owns authorization; row-level security is not enabled or claimed.
- PostgreSQL-specific semantics are intentional and documented rather than hidden behind a database-neutral abstraction.

## References

- [PostgreSQL GRANT](https://www.postgresql.org/docs/18/sql-grant.html)
- [PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [PostgreSQL 18 UUID functions](https://www.postgresql.org/docs/18/functions-uuid.html)
- [PostgreSQL 17 UUID functions](https://www.postgresql.org/docs/17/functions-uuid.html)
- [PostgreSQL 17 RETURNING](https://www.postgresql.org/docs/17/dml-returning.html)
- [Drizzle migrations](https://orm.drizzle.team/docs/migrations)
