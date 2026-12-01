# PostgreSQL experiments

Small, reproducible SQL scenarios make the booking invariants visible without an HTTP client. Run them only in a local development or disposable test database after migrations. They are not part of application startup.

The `basics` scripts use short transactions against `app.workshops` and roll their writes back. The concurrency scenarios create their own `seatlab_experiments` schema, with no runtime grants. They never modify real reservations or workshop availability.

## Open psql

From the repository root, in PowerShell or bash/zsh:

```sh
docker compose exec postgres psql -h 127.0.0.1 -U seatlab_migrator -d seatlab -W
```

Enter the migrator password. `\i` below is a psql command that reads and runs a SQL file inside the container. If a script stops inside an aborted transaction, run `ROLLBACK;` before continuing.

## RETURNING and constraints

```sql
\i /seatlab/experiments/basics/01-returning.sql
\i /seatlab/experiments/basics/02-constraint-failure.sql
\i /seatlab/experiments/basics/03-explain.sql
```

| Script                      | Expected observation                                                                                                       |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `01-returning.sql`          | UUID version 7; first decrement returns `before=1`, `after=0`; second returns zero rows; rollback leaves zero example rows |
| `02-constraint-failure.sql` | SQLSTATE `23514` for negative availability; rollback leaves zero invalid rows                                              |
| `03-explain.sql`            | Actual query plan and buffer activity for a bounded catalog read                                                           |

`RETURNING` reads the row changed by the write, saving a separate successful-path query. Zero affected rows is a result the application must interpret, not a database exception. `CHECK` protects the database even when a client bypasses the API. It complements `NOT NULL` rather than replacing it.

`EXPLAIN (ANALYZE, BUFFERS)` actually executes the statement. Here it is a read. The same command on an `UPDATE` or `DELETE` would perform the writes. `cost` is a planner estimate, not milliseconds; `actual time` measures execution; a shared-buffer hit differs from reading a page into shared buffers. A sequential scan can be optimal for a tiny table. Do not disable it merely to force an index into the plan.

## Reproduce a lost update

Open two psql sessions, A and B, with the same command above. In A, prepare and reset only the demonstration scenarios:

```sql
\i /seatlab/experiments/concurrency/00-setup.sql
\i /seatlab/experiments/concurrency/01-reset.sql
```

Run the following read in **both sessions before either write**:

```sql
\i /seatlab/experiments/concurrency/02-unsafe-read.sql
```

Both sessions see one seat. The query uses `\gset` to put `available` into a client-side variable named `seen`. There is no semicolon before `\gset`: it executes the buffered query itself.

In A:

```sql
\i /seatlab/experiments/concurrency/03-unsafe-write-a.sql
```

In B:

```sql
\i /seatlab/experiments/concurrency/04-unsafe-write-b.sql
```

B waits for A's row lock. Now commit in A:

```sql
COMMIT;
```

B completes using its stale value. Inspect in either session:

```sql
\i /seatlab/experiments/concurrency/05-result.sql
```

For `unsafe`, expect `available=0`, `claim_rows=2`, `claimed_units=2` and `claimed_by_counter=1`. The availability CHECK still passes, but the counter lost a business update. A transaction around an unsafe read/overwrite is not sufficient by itself.

The expression `:'seen'::integer` quotes a psql variable as a SQL literal, then explicitly casts it. Its problem is the stale value, not SQL interpolation.

## Observe the conditional update

Finish both prior transactions. In A:

```sql
\i /seatlab/experiments/concurrency/06-safe-write-a.sql
```

In B:

```sql
\i /seatlab/experiments/concurrency/07-safe-write-b.sql
```

B waits. Commit in A:

```sql
COMMIT;
```

B rechecks `available >= 1` against the committed row and inserts no claim. Inspect again:

```sql
\i /seatlab/experiments/concurrency/05-result.sql
```

For `safe`, expect `available=0`, `claim_rows=1`, `claimed_units=1` and `claimed_by_counter=1`. The data-modifying CTE names the rows successfully decremented; the claim insert reads only those rows. No changed row means no claim.

This protects capacity for distinct requests. Duplicate retries still require the API's scoped idempotency receipt.

## Observe rollback after a partial success

With no transaction left open:

```sql
\i /seatlab/experiments/concurrency/08-rollback.sql
```

The inventory update first succeeds. The following insert deliberately violates `quantity > 0`. `ROLLBACK` reverses the earlier successful update as well. Expect `available=1` and zero claims for `rollback`.

The two deliberate-failure scripts temporarily disable `ON_ERROR_STOP` so they can reach their own rollback. Migration and setup scripts keep error stopping enabled.

## Compatibility

| Feature                             | PostgreSQL 18   | PostgreSQL 17                        | MySQL 8.4                                     |
| ----------------------------------- | --------------- | ------------------------------------ | --------------------------------------------- |
| Built-in UUIDv7 generation          | `uuidv7()`      | Requires another generator/extension | No direct equivalent for this SQL             |
| Ordinary DML `RETURNING`            | Supported       | Supported                            | INSERT/UPDATE do not support this same clause |
| Explicit `old`/`new` in `RETURNING` | Supported       | This syntax is unavailable           | This syntax is unavailable                    |
| `psql` backslash commands           | Client commands | Client commands                      | Not SQL and not MySQL commands                |

SQL is a language; PostgreSQL and MySQL are database engines with different extensions. These scripts deliberately target PostgreSQL 18.

## References

- [Read Committed and concurrent updates](https://www.postgresql.org/docs/18/transaction-iso.html#XACT-READ-COMMITTED)
- [PostgreSQL 18 RETURNING](https://www.postgresql.org/docs/18/dml-returning.html) and [PostgreSQL 17 RETURNING](https://www.postgresql.org/docs/17/dml-returning.html)
- [PostgreSQL 18 UUID functions](https://www.postgresql.org/docs/18/functions-uuid.html) and [PostgreSQL 17 UUID functions](https://www.postgresql.org/docs/17/functions-uuid.html)
- [EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html)
- [MySQL 8.4 INSERT](https://dev.mysql.com/doc/refman/8.4/en/insert.html) and [UPDATE](https://dev.mysql.com/doc/refman/8.4/en/update.html)
