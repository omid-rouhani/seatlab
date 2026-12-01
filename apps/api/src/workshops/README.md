# Workshop catalog

The public catalog supports a bounded list and a single-workshop lookup. Authentication is required only when reserving a seat.

`GET /api/workshops` selects explicit public columns, orders by the UUID primary key descending and limits the result to 20 rows. The limit bounds both database work and response size. UUIDv7 tends to preserve creation-time locality; its order is not a guarantee of transaction commit order.

`GET /api/workshops/:id` validates a UUIDv7 before querying the primary key. A missing row produces `404`. Timestamps are serialized as ISO strings at the response boundary.

The catalog intentionally has no search, cursor pagination or total-count query yet. Add those when the product needs them, with corresponding query plans and indexes. A small catalog does not justify a speculative full-text index or a cache that can show stale capacity.

| File                      | Responsibility                            |
| ------------------------- | ----------------------------------------- |
| `workshops.controller.ts` | Public HTTP routes and path validation    |
| `workshops.service.ts`    | Bounded reads and response serialization  |
| `workshop.schemas.ts`     | Runtime path schema                       |
| `workshop.types.ts`       | Table-derived row and HTTP response types |

Displayed availability is a snapshot. The reservation transaction always checks actual capacity again; the UI's seat counter is not an authorization or consistency boundary.

[PostgreSQL UUID functions](https://www.postgresql.org/docs/18/functions-uuid.html) · [Drizzle select](https://orm.drizzle.team/docs/select)
