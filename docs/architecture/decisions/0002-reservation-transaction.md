# ADR 0002: Commit the reservation and its receipt together

Status: Accepted

## Context

Two independent failures need different controls. Concurrent customers can oversell a workshop if both read an old availability value before writing. A retry can also create a second reservation after the first request committed but its response was lost.

A JavaScript mutex or a disabled button would only coordinate one process or one browser. A response cache written after committing the reservation would leave a crash window between the business write and the retry record.

## Decision

Use one PostgreSQL transaction at `READ COMMITTED` isolation. It claims a unique request key, updates capacity conditionally, creates the reservation, and completes the request receipt before committing. The uniqueness scope is `(actor_id, operation, key)`; the current operation version is `reserve:v1`.

The request fingerprint is SHA-256 over a deterministic array containing the operation, normalized workshop ID, and quantity. The actor is part of the uniqueness scope. A repeated key with a different fingerprint receives `409 IDEMPOTENCY_KEY_REUSED`.

### Claim and replay

`INSERT ... ON CONFLICT DO NOTHING RETURNING id` claims the key. If another transaction already owns it, the insert waits within a bounded lock timeout. A separate `SELECT` then reads the committed receipt using a new statement snapshot. Keeping that read separate matters under `READ COMMITTED` when the conflicting row was committed after the insert statement began.

A repeated matching request returns the persisted HTTP status and JSON body, with `Idempotency-Replayed: true`. The receipt is parsed again through Zod before use.

### Inventory update

The central SQL shape is:

```sql
UPDATE app.workshops
SET available = available - $2
WHERE id = $1
  AND available >= $2
RETURNING id;
```

`$1` and `$2` are bound values, not interpolated SQL text. The predicate and decrement happen within the same write. PostgreSQL coordinates conflicting updates on the row and rechecks the predicate against its updated version. `RETURNING` tells the application whether this request actually acquired capacity without an extra success read.

If no row was updated, a separate lookup distinguishes a missing workshop from insufficient capacity. This distinction assumes the current product's mutation model; a future deletion or cancellation workflow must review it.

### Commit policy

| Outcome                                    | Transaction                                           | Stored for replay               |
| ------------------------------------------ | ----------------------------------------------------- | ------------------------------- |
| Reservation created                        | Commit                                                | `201` and the reservation body  |
| Workshop missing                           | Commit                                                | `404 WORKSHOP_NOT_FOUND`        |
| Capacity insufficient                      | Commit                                                | `409 INSUFFICIENT_CAPACITY`     |
| Same key, changed payload                  | Return conflict without changing the existing receipt | Original receipt remains intact |
| Unexpected database or application failure | Roll back                                             | No new committed receipt        |

A stored capacity conflict remains that request's result even if seats become available later. An intentional new attempt needs a new key.

Lock waiting is limited to 750 ms for the reservation transaction; the connection's statement timeout is 3 seconds. Recognized lock, timeout, serialization and deadlock failures map to `503 DATABASE_BUSY` with `Retry-After: 1`. The client must keep the original key and payload while resolving that operation.

## Browser recovery

The client stores a nonsecret intent in `sessionStorage` before issuing the mutation. It keeps the quantity fixed while the outcome is unresolved. An unknown error or timeout produces an uncertain state, not an invitation to generate another key.

A terminal receipt allows the user to explicitly start a new reservation. The intent is scoped to the authenticated actor and workshop; the API derives the authoritative actor from the session, never from the request body.

## Consequences

- Each retained scoped key identifies one committed business outcome.
- Inventory and the retry record cannot diverge through a partial commit on this path.
- Hot workshops serialize inventory writes on their shared row; this is the cost of the current invariant.
- Receipts grow over time. There is no automatic deletion or key-reuse policy in this release.
- The contract does not deduplicate two different keys for the same human intention.
- It does not provide exactly-once network delivery, payment guarantees, or recovery after the browser loses its stored intent.

## References

- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/18/transaction-iso.html)
- [PostgreSQL INSERT and ON CONFLICT](https://www.postgresql.org/docs/18/sql-insert.html)
- [PostgreSQL RETURNING](https://www.postgresql.org/docs/18/dml-returning.html)
- [Drizzle transactions](https://orm.drizzle.team/docs/transactions)
