# SeatLab API

A NestJS modular monolith for workshop discovery, authenticated reservations and safe retries. PostgreSQL owns inventory and request receipts, so correctness does not depend on an in-memory lock or a single API process.

[Project overview](../../README.md) · [Database operations](../../infra/postgres/README.md) · [API tests](test/README.md)

## Modules

| Module                                     | Responsibility                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| [Workshops](src/workshops/README.md)       | Bounded public catalog and workshop lookup                                            |
| [Reservations](src/reservations/README.md) | Capacity, reservation records and idempotency receipts in one transaction             |
| [Auth](src/auth/README.md)                 | Credential verification, PostgreSQL session storage, expiry and sign-out              |
| [Database](src/database/README.md)         | Validated configuration, pooled Drizzle connection, schema and safe error translation |

Controllers validate HTTP input and translate outcomes. Services define use cases. Small functions implement transaction steps without introducing a generic repository hierarchy. Feature types derive from Zod schemas or Drizzle table definitions where those definitions already own the contract.

## Run locally

Complete the root setup first, including PostgreSQL bootstrap, migrations, seeds and runtime grants. From the repository root:

```sh
pnpm dev:api
```

The API listens on `http://127.0.0.1:3001/api`. The loopback binding is intentional for local development. Deployment requires an explicit reverse proxy and binding policy.

```sh
pnpm --filter api lint
pnpm --filter api exec tsc --noEmit
pnpm --filter api test
pnpm --filter api test:e2e
pnpm --filter api build
```

`--filter api` selects this workspace package. The end-to-end suite needs a migrated, seeded local test database; unit tests do not.

## HTTP contract

| Method | Path                                      | Authentication       | Successful response                         |
| ------ | ----------------------------------------- | -------------------- | ------------------------------------------- |
| `GET`  | `/api/health`                             | Public               | `200` process liveness                      |
| `GET`  | `/api/workshops`                          | Public               | `200` array of at most 20 workshops         |
| `GET`  | `/api/workshops/:id`                      | Public               | `200` workshop                              |
| `POST` | `/api/auth/sign-in`                       | Public, rate limited | `200` public user fields and session cookie |
| `GET`  | `/api/auth/me`                            | Session cookie       | `200` public user fields                    |
| `POST` | `/api/auth/sign-out`                      | Public, idempotent   | `204`, session revoked and cookie cleared   |
| `POST` | `/api/workshops/:workshopId/reservations` | Session cookie       | `201` reservation receipt                   |

The liveness endpoint does not query PostgreSQL and is not a dependency readiness probe.

### Sign in

```http
POST /api/auth/sign-in
Content-Type: application/json
Origin: http://127.0.0.1:3000
```

```json
{
  "email": "customer-a@seatlab.test",
  "password": "your-locally-generated-password"
}
```

Keep the returned cookie in a cookie jar, such as Postman's. Never use the session token as a Bearer header. Responses expose only `id`, `email` and `displayName` under `user`.

### Reserve seats

```http
POST /api/workshops/<workshop-uuidv7>/reservations
Content-Type: application/json
Idempotency-Key: <one-uuid-for-this-logical-attempt>
Origin: http://127.0.0.1:3000
```

```json
{ "quantity": 1 }
```

`quantity` must be an integer from 1 to 10. Extra properties are rejected; the authenticated session supplies the actor. A successful body has this shape:

```json
{
  "id": "019ad0b7-7900-7000-8000-000000000010",
  "workshopId": "019ad0b7-7900-7000-8000-000000000020",
  "quantity": 1,
  "createdAt": "2026-12-01T10:00:00.000Z",
  "status": "reserved"
}
```

These IDs and the timestamp illustrate the response shape. Use an actual workshop ID returned by the catalog. Repeating an identical request with the same actor and key returns the stored status and body. `Idempotency-Replayed` distinguishes a replay from the original response; both successful responses are `201`.

| Outcome                       | Status | Code or behavior                                            |
| ----------------------------- | ------ | ----------------------------------------------------------- |
| Invalid input or missing key  | `400`  | No receipt or inventory change                              |
| Missing/invalid session       | `401`  | No reservation attempt                                      |
| Rejected browser origin       | `403`  | No mutation                                                 |
| Unknown workshop              | `404`  | `WORKSHOP_NOT_FOUND`, stored receipt                        |
| Insufficient seats            | `409`  | `INSUFFICIENT_CAPACITY`, stored receipt                     |
| Same key, different payload   | `409`  | `IDEMPOTENCY_KEY_REUSED`, original receipt preserved        |
| Sign-in limit reached         | `429`  | Retry after the rate limit window                           |
| Retryable database contention | `503`  | `DATABASE_BUSY`, `Retry-After: 1`; reuse the same key       |
| Unexpected server failure     | `500`  | Generic response without SQL, parameters or credential data |

An HTTP timeout is an uncertain outcome: the database may already have committed. Retrying with the same key resolves it safely. Generating a new key means a new logical purchase attempt.

## Configuration boundaries

| File             | Purpose                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------- |
| `.env`           | Runtime `DATABASE_URL`, `NODE_ENV` and exact `WEB_ORIGIN`                               |
| `.env.migration` | Owner connection in `MIGRATION_DATABASE_URL`, used only by migration and seed tools     |
| `.env.auth-seed` | Development/test passwords in `SEED_CUSTOMER_A_PASSWORD` and `SEED_CUSTOMER_B_PASSWORD` |

The application validates configuration at startup. `WEB_ORIGIN` cannot contain a trailing slash, path or credentials. `NODE_ENV=production` requires HTTPS. Migration credentials are never injected into the runtime application. Keep all populated environment files untracked.

## Scope

This repository implements a bounded booking workflow. Account registration, payment processing, cancellation, distributed messaging and a public deployment are not implemented. The in-memory sign-in limiter is suitable for the current single-instance local topology; multiple public replicas need shared rate-limit state and a trusted proxy/client-IP design.

## References

- [NestJS authentication](https://docs.nestjs.com/security/authentication)
- [NestJS validation](https://docs.nestjs.com/application/validation)
- [Drizzle transactions](https://orm.drizzle.team/docs/transactions)
- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/18/transaction-iso.html)
