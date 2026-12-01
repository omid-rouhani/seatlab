# HTTP API contract

[Documentation index](README.md) | [Postman collection](postman/README.md)

Local base URL: `http://127.0.0.1:3001`. All routes use the `/api` prefix. JSON examples below are illustrative; identifiers and timestamps differ in a running database.

## Routes

| Method | Route                                     | Authentication         | Successful response                      |
| ------ | ----------------------------------------- | ---------------------- | ---------------------------------------- |
| `GET`  | `/api/health`                             | Public                 | `200` process liveness                   |
| `GET`  | `/api/workshops`                          | Public                 | `200` array of up to 20 workshops        |
| `GET`  | `/api/workshops/:id`                      | Public                 | `200` workshop                           |
| `POST` | `/api/auth/sign-in`                       | Public, rate-limited   | `200` user projection and session cookie |
| `GET`  | `/api/auth/me`                            | Session                | `200` current user projection            |
| `POST` | `/api/auth/sign-out`                      | Public, safe to repeat | `204` with no body                       |
| `POST` | `/api/workshops/:workshopId/reservations` | Session                | `201` new or replayed reservation        |

Browser writes must have an allowed origin. The supplied Postman collection sends `Origin: http://127.0.0.1:3000`; this must match the configured `WEB_ORIGIN`. Native CSRF checks and normal JSON validation can produce different error representations, so clients should not assume that every failure has a domain `code` field.

## Health and catalog

`GET /api/health` returns:

```json
{
  "status": "ok",
  "service": "seatlab-api"
}
```

This reports API liveness. It does not query PostgreSQL or promise that a reservation can currently complete.

Each catalog item has this shape:

```json
{
  "id": "019aeec0-1200-7000-8000-000000000010",
  "slug": "postgres-concurrency",
  "title": "PostgreSQL: prevent overselling",
  "capacity": 12,
  "available": 11,
  "createdAt": "2026-12-01T10:00:00.000Z"
}
```

The list is ordered by UUIDv7 ID descending and capped at 20. It is not an exhaustive paginated catalog. An invalid workshop ID returns `400`; a valid but missing ID returns `404`. The current schema expects a UUIDv7 workshop identifier.

## Sign in and current identity

```json
{
  "email": "customer-a@seatlab.test",
  "password": "<your locally generated password>"
}
```

The example password is a placeholder, not a usable credential. Email is trimmed and lowercased under the application's identity policy. Password text is preserved. Unknown properties are rejected by the strict input schema.

On success, sign-in sets the session cookie and returns the same public projection used by `/api/auth/me`:

```json
{
  "user": {
    "id": "019ad0b7-7900-7000-8000-000000000001",
    "email": "customer-a@seatlab.test",
    "displayName": "Customer A"
  }
}
```

A wrong password, unknown account, or disabled account receives:

```json
{
  "statusCode": 401,
  "code": "INVALID_CREDENTIALS",
  "message": "Email or password is incorrect"
}
```

Sign-in can also return `400` for invalid input and `429` for throttling. The current limits are five attempts per minute per normalized account and ten per minute per IP in one process. `/me` returns `401` when the session is missing, expired, revoked, or no longer associated with an enabled user.

Sign-out revokes the session and expires the cookie. Repeating sign-out with a missing, expired or already-revoked session still returns `204`. An in-flight mutation authorized before revocation may complete.

## Reserve seats

Send `POST /api/workshops/:workshopId/reservations` with a valid session cookie, `Content-Type: application/json`, and `Idempotency-Key: <uuid>`.

```json
{
  "quantity": 1
}
```

`quantity` must be an integer from 1 through 10. A numeric string such as `"1"` is invalid. The body must not include `actorId`, price, capacity, or other fields. The API gets the actor from the authenticated session.

The idempotency key accepts a UUID; it does not need to be UUIDv7. The browser uses `crypto.randomUUID()` for this request key. Database record IDs are generated separately as UUIDv7 values.

### Success

Status: `201 Created`. Headers: `Cache-Control: no-store` and `Idempotency-Replayed: false` for a new receipt or `true` for a replay.

```json
{
  "id": "019aeec0-1300-7000-8000-000000000011",
  "workshopId": "019aeec0-1200-7000-8000-000000000010",
  "quantity": 1,
  "status": "reserved",
  "createdAt": "2026-12-01T10:00:01.000Z"
}
```

A replay returns the stored status and body, including the original ID and timestamp. It does not create another reservation or refresh the original receipt into a different outcome.

### Domain outcomes

| Status | Code                     | Meaning                                                                | Client behavior                                                                     |
| ------ | ------------------------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `404`  | `WORKSHOP_NOT_FOUND`     | No matching workshop                                                   | Treat the receipt as final for this key                                             |
| `409`  | `INSUFFICIENT_CAPACITY`  | Enough seats could not be acquired                                     | Treat the receipt as final for this key                                             |
| `409`  | `IDEMPOTENCY_KEY_REUSED` | The same actor and key were used with a different workshop or quantity | Preserve the original operation for investigation; do not silently substitute a key |

Domain errors use this shape:

```json
{
  "statusCode": 409,
  "code": "INSUFFICIENT_CAPACITY",
  "message": "Not enough seats are available"
}
```

### Validation and transient errors

| Status | Example                               | Meaning                                                          |
| ------ | ------------------------------------- | ---------------------------------------------------------------- |
| `400`  | `INVALID_IDEMPOTENCY_KEY`             | Missing or invalid request key; no reservation accepted          |
| `400`  | Native validation response            | Invalid path or body                                             |
| `401`  | Native authentication response        | A valid session is required before the receipt can be accessed   |
| `403`  | Origin rejection                      | A browser write failed the origin policy                         |
| `503`  | `DATABASE_BUSY` with `Retry-After: 1` | A recognized database contention or timeout failure              |
| `500`  | Generic internal error                | Unexpected failure; internal SQL and parameters are not returned |

After a timeout, a disconnected response, or an unknown intermediary failure, the client cannot infer that nothing happened. Retry the same logical request with the same actor, workshop, quantity, and key. Do not create a new key merely because the response is missing.

Stored receipts currently have no retention expiry. Changing that policy requires defining how long clients may safely retry old operations. See [ADR 0002](architecture/decisions/0002-reservation-transaction.md).
