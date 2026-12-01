# Reservations

The reservation use case keeps three writes in one PostgreSQL transaction: claim a logical request, decrement capacity and persist its result. The response is sent only after commit.

## Request identity

An idempotency receipt is unique by `(actor_id, operation, key)`. The actor comes from the session; `operation` is the versioned constant `reserve:v1`; the client supplies a UUID key.

A SHA-256 fingerprint covers the operation, canonical workshop ID and validated quantity. The same key with different input is rejected without modifying the original receipt. The fingerprint is an equality check for request content, not an authentication mechanism.

## Transaction flow

1. Set a transaction-local lock timeout of 750 ms.
2. `INSERT ... ON CONFLICT DO NOTHING RETURNING id` claims the scoped key.
3. If another transaction already claimed it, a separate `SELECT` reads the committed receipt with a fresh Read Committed snapshot.
4. The owning request changes capacity with a conditional `UPDATE`.
5. Insert a reservation for a successful decrement, or construct a `404`/`409` domain outcome.
6. Persist the status and JSON response, then commit.

The inventory statement is equivalent to:

```sql
UPDATE app.workshops
SET available = available - $2
WHERE id = $1
  AND available >= $2
RETURNING id;
```

`$1` and `$2` are bound values. Drizzle generates the parameters; request values are not interpolated into SQL strings. The predicate and decrement happen in the same statement, so another API process cannot make a stale read followed by an unconditional write. PostgreSQL rechecks the predicate after waiting for a concurrent updater.

`RETURNING` provides the affected row without a second success-path read. Zero rows means no capacity was changed. A follow-up lookup distinguishes an unknown workshop from insufficient capacity.

## Why a transaction still matters

The conditional update prevents overselling. It does not prevent duplicate business operations when a client retries after a lost response. The unique request claim handles duplicates. The transaction makes the inventory, reservation and receipt succeed or roll back together.

Known `404` and insufficient-capacity `409` outcomes are returned from the transaction so their receipts commit. Unexpected exceptions are thrown, rolling everything back. A sold-out receipt remains sold out if stock is later replenished; a new key represents a new attempt.

The unique `reservations.request_id` also prevents two reservation rows for one receipt. `CHECK` constraints reject impossible inventory and quantity values independently of HTTP validation.

## Files

| File                         | Responsibility                                                 |
| ---------------------------- | -------------------------------------------------------------- |
| `reservations.controller.ts` | HTTP validation, authenticated actor, status and replay header |
| `reservations.service.ts`    | Transaction boundary and receipt completion                    |
| `request-receipt.ts`         | Scoped claim, payload fingerprint and replay                   |
| `create-reservation.ts`      | Conditional capacity update and reservation insert             |
| `reservation.schemas.ts`     | Input and persisted-receipt validation                         |
| `reservation.types.ts`       | Schema-derived contracts and driver-derived transaction type   |

## Failure behavior

Lock timeout, query cancellation, serialization failure and deadlock map to `503` with `Retry-After: 1`. The caller retains the original key. No automatic transaction retry is hidden inside the service.

Receipts currently have no expiry policy. Deleting one can remove duplicate protection, so retention must be designed with the business retry window. The guarantee is one committed effect per retained scoped key, not a global exactly-once guarantee for arbitrary client actions.

The [integration tests](../../test/reservations/) use two independent Nest applications sharing PostgreSQL. They assert last-seat contention, duplicate requests, actor scoping, changed payloads, rollback and stable domain-error replay.

[PostgreSQL Read Committed](https://www.postgresql.org/docs/18/transaction-iso.html#XACT-READ-COMMITTED) · [RETURNING](https://www.postgresql.org/docs/18/dml-returning.html) · [Drizzle transactions](https://orm.drizzle.team/docs/transactions)
