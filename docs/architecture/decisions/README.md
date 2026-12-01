# Architecture decision records

[Architecture](../README.md) | [Documentation index](../../README.md)

Each record states a concrete problem, the decision made for the current system, and the consequences that future changes must respect. The records describe implemented choices; possible extensions live in [future directions](../../future-directions.md).

| Record                                      | Decision                                                              | Status   |
| ------------------------------------------- | --------------------------------------------------------------------- | -------- |
| [0001](0001-modular-monolith.md)            | A modular NestJS monolith with a separate Next.js frontend            | Accepted |
| [0002](0002-reservation-transaction.md)     | Inventory, reservation and idempotency receipt share one transaction  | Accepted |
| [0003](0003-server-side-sessions.md)        | Revocable PostgreSQL sessions behind a narrow web cookie bridge       | Accepted |
| [0004](0004-postgres-boundaries.md)         | Relational invariants, UUIDv7 and separate database roles             | Accepted |
| [0005](0005-interface-and-documentation.md) | English application with linked English and Persian project overviews | Accepted |

When a decision changes, add the replacement record, mark the old record as superseded, and link both. Keep the reasoning that explains why the previous design was appropriate at the time.
