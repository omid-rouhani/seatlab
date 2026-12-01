# PostgreSQL operations

SeatLab runs PostgreSQL in Docker while Node processes run on the host for reliable local hot reload. The same Compose configuration works with Docker Desktop's Linux engine on Windows and with Docker Engine plus the Compose plugin on Linux.

[Project setup](../../README.md) · [Schema design](../../apps/api/src/database/README.md) · [SQL experiments](experiments/README.md)

## Initialization order

1. Create private local environment files using the root setup instructions.
2. Start PostgreSQL and wait for its health check.
3. Run `bootstrap.sql` as the administrator to create restricted roles.
4. Run Drizzle migrations as `seatlab_migrator`.
5. Seed the catalog and development accounts as the migrator.
6. Run `grant-runtime.sql` as the administrator.
7. Start the API with the `seatlab_app` connection.

`grant-runtime.sql` cannot create missing application tables. If it reports `schema "app" does not exist`, inspect the migration step and target database first. Creating an empty schema does not repair a failed migration.

## Database roles

| Role               | Purpose                                  | Privileges                                                      |
| ------------------ | ---------------------------------------- | --------------------------------------------------------------- |
| `postgres`         | Bootstrap and explicit administration    | Database administration; never used by the API                  |
| `seatlab_migrator` | Schema migrations, seeds and maintenance | Creates/owns application objects; no superuser or role creation |
| `seatlab_app`      | Runtime API queries                      | Only explicit schema, table and column permissions              |

`bootstrap.sql` reads passwords from container environment variables into psql variables, then quotes them as SQL literals. Password values are not embedded in the tracked file. The script revokes public database/schema privileges and restricts each role's search path to `pg_catalog`.

The runtime can read workshops and update only `available`; insert/read reservations and request receipts; complete only receipt response fields; read selected credential/user columns; create/read/delete sessions and update only their activity timestamp. It cannot create tables, insert workshops, change prices/capacity, reset passwords or extend absolute session expiry.

`NOBYPASSRLS` prevents bypass if row-level security is added. This project does not currently enable RLS. Authorization is implemented in the application and backed by these database privileges; these are distinct layers.

## Scripts

| Script                       | Purpose                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `bootstrap.sql`              | Roles, connection rights, protected namespaces and role passwords                   |
| `grant-runtime.sql`          | Explicit permissions after migrations exist                                         |
| `verify-runtime.sql`         | Inspect and assert effective table and column permissions as the runtime role       |
| `inspect-auth.sql`           | Inspect public user metadata and aggregate session properties without tokens/hashes |
| `prune-expired-sessions.sql` | Remove at most 500 absolutely expired sessions per transaction                      |

The bootstrap and grant scripts are repeatable for this managed local database. Existing role memberships or unrelated historical column grants are outside their contract; use `verify-runtime.sql` to inspect effective permissions after changes rather than assuming a table-wide `REVOKE` removes every inherited privilege.

## Interactive inspection

From the repository root, this command works in PowerShell and bash/zsh:

```sh
docker compose exec postgres psql -h 127.0.0.1 -U seatlab_app -d seatlab -W
```

Enter the application's database password at the prompt. Then run:

```sql
\i /seatlab/verify-runtime.sql
\q
```

The expected privilege results include `can_read_workshops=true`, `can_update_available=true`, `can_update_capacity=false`, `can_touch_session=true` and `can_extend_session=false`. Table-wide `can_update_workshops=false` is correct: access is granted to one column, not the entire table. A mismatched role, unexpected permission or unknown boolean result raises an error and stops `db:setup` or CI.

For owner-only inspection and maintenance, open psql as `seatlab_migrator`:

```sh
docker compose exec postgres psql -h 127.0.0.1 -U seatlab_migrator -d seatlab -W
```

```sql
\i /seatlab/inspect-auth.sql
\i /seatlab/prune-expired-sessions.sql
\q
```

The prune statement orders expired rows, locks a bounded batch with `FOR UPDATE SKIP LOCKED`, and deletes using that batch. Concurrent maintenance workers skip already-locked rows. `RETURNING id` reports only deleted row IDs. Idle-expired sessions are rejected by authentication even before absolute-expiry cleanup removes them.

## Migration discipline

The committed Drizzle history introduces workshops, reservations/receipts and session authentication in three migrations. The auth migration preserves the known reservation actors before adding foreign keys. Their accounts remain disabled until a development/test seed sets passwords.

The PostgreSQL 18 `uuidv7()` default requires PostgreSQL 18 or an intentional compatibility migration. PostgreSQL 17 does not provide that built-in function. Ordinary `INSERT/UPDATE/DELETE ... RETURNING` already exists in PostgreSQL 17; explicitly referencing `old` and `new` in the experiment's `RETURNING` clause requires PostgreSQL 18.

Do not remove a Docker volume to fix a grant or migration error. Read the failing step, verify credentials and database identity, and repair the intended migration path. Volume deletion is a deliberate data reset.

## References

- [PostgreSQL privileges](https://www.postgresql.org/docs/18/ddl-priv.html)
- [PostgreSQL GRANT](https://www.postgresql.org/docs/18/sql-grant.html)
- [PostgreSQL UUID functions](https://www.postgresql.org/docs/18/functions-uuid.html)
- [PostgreSQL RETURNING](https://www.postgresql.org/docs/18/dml-returning.html)
- [psql](https://www.postgresql.org/docs/18/app-psql.html)
