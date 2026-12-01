# Architecture

[Documentation index](../README.md) | [Decision records](decisions/README.md)

SeatLab has two application processes and one PostgreSQL database. Next.js owns the browser experience and acts as a backend for the frontend. NestJS owns authentication and booking rules. PostgreSQL owns the durable state and the constraints that make concurrent reservations safe.

## System boundaries

```mermaid
flowchart TD
    Browser["Browser"] --> Web["Next.js web"]
    Postman["Postman"] --> API["NestJS API"]
    Web --> API
    API --> Auth["Auth module"]
    API --> Workshops["Workshops module"]
    API --> Reservations["Reservations module"]
    Auth --> DB["PostgreSQL"]
    Workshops --> DB
    Reservations --> DB
    Migration["Migration process"] --> DB
```

The browser uses same-origin Next.js pages and Server Actions. Server-side web code calls a fixed API base URL and forwards only the configured session cookie. Postman can address Nest directly for API verification.

| Boundary                 | Responsibility                                                                    | Does not own                                    |
| ------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------- |
| Next.js server           | Page composition, server-side API calls, session cookie bridge, action validation | Capacity updates or authoritative user identity |
| Client components        | Form interaction, pending states, nonsecret reservation intent recovery           | Database access or access-control decisions     |
| Nest auth module         | Credential verification, session creation, identity and revocation                | Workshop inventory                              |
| Nest workshops module    | Bounded public catalog and workshop detail reads                                  | Reservation writes                              |
| Nest reservations module | Idempotency claim, inventory change, reservation and receipt                      | Password verification or UI state               |
| Database module          | Connection pool, schema, migrations and safe exception mapping                    | Product workflow orchestration                  |
| PostgreSQL               | Atomic commits, uniqueness, foreign keys and row constraints                      | HTTP status delivery to the client              |

The API is a modular monolith, not a set of independently deployed microservices. Nest modules express ownership without introducing a network hop between inventory, receipts, and reservations.

## A reservation, end to end

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Next.js
    participant A as NestJS
    participant P as PostgreSQL
    B->>B: Save the nonsecret request intent
    B->>W: Submit quantity and existing request key
    W->>A: Forward the selected session cookie
    A->>P: Resolve session and user
    P-->>A: Authenticated identity
    A->>P: Begin transaction and claim the key
    alt A committed receipt already exists
        P-->>A: Stored payload hash and receipt
    else A new request owns the key
        A->>P: Decrease inventory where enough seats remain
        A->>P: Insert reservation and complete receipt
    end
    A->>P: Commit
    A-->>W: Receipt and replay header
    W-->>B: Definitive result or recoverable uncertainty
```

The actual Next action checks the current user before forwarding a reservation; Nest authenticates the write again. The database transaction begins only after authentication and request validation. No network request to another service runs inside the reservation transaction.

On a successful new request, three effects commit together: reduced availability, one reservation, and a complete idempotency receipt. A capacity conflict or missing workshop also gets a completed receipt. Unexpected exceptions roll back the entire transaction.

A timeout does not establish whether the transaction committed. The browser therefore keeps the same key, workshop, and quantity until it has a definitive receipt. See [ADR 0002](decisions/0002-reservation-transaction.md).

## Data model

```mermaid
erDiagram
    users ||--o{ auth_sessions : authenticates
    users ||--o{ idempotency_requests : scopes
    users ||--o{ reservations : owns
    workshops ||--o{ reservations : receives
    idempotency_requests ||--o| reservations : identifies

    users {
        uuid id PK
        varchar email UK
        text password_hash
        boolean enabled
    }
    auth_sessions {
        uuid id PK
        varchar token_hash UK
        uuid user_id FK
        timestamptz expires_at
        timestamptz last_active_at
    }
    workshops {
        uuid id PK
        varchar slug UK
        integer capacity
        integer available
    }
    idempotency_requests {
        uuid id PK
        uuid actor_id FK
        varchar operation
        uuid key
        char request_hash
        smallint status_code
        jsonb response_body
    }
    reservations {
        uuid id PK
        uuid workshop_id FK
        uuid actor_id FK
        uuid request_id FK,UK
        integer quantity
    }
```

The diagram highlights key relationships rather than every column. The authoritative schema is in [schema.ts](../../apps/api/src/database/schema.ts) and [auth.schema.ts](../../apps/api/src/database/auth.schema.ts).

| Invariant                                                      | Database mechanism                                |
| -------------------------------------------------------------- | ------------------------------------------------- |
| Availability stays within zero and capacity                    | `CHECK` plus a conditional inventory update       |
| Reservation quantity is between one and ten                    | `CHECK` and Zod request validation                |
| A user cannot reuse one scoped key for two operations          | Unique constraint on `(actor_id, operation, key)` |
| One request cannot create two reservations                     | Unique `reservations.request_id`                  |
| A reservation points to an existing user, workshop and receipt | Foreign keys with restricted deletion             |
| Session tokens do not appear as raw values in storage          | Hashed token identifier with a unique index       |
| An enabled account has a password hash                         | `CHECK` on account state                          |

Foreign keys and checks supplement application logic. They do not prove that every writer decrements inventory correctly. The booking service remains the owner of that workflow, and the runtime database role restricts what it can modify.

## Queries, indexes, and JSON

UUIDv7 identifiers are generated by PostgreSQL 18. The catalog orders by the primary key and limits results to 20; this is a bounded list, not a pagination or search endpoint. An identifier carries time information and is never treated as a secret or permission.

Indexes support concrete access paths: unique email lookup, unique session hash lookup, session expiry maintenance, reservation foreign-key access, and idempotency key lookup. Each new index adds write and storage cost, so the schema does not index every column.

JSONB is reserved for two flexible boundaries: a versioned reservation response body and optional session metadata. User IDs, inventory, quantities, timestamps, and searchable identity fields stay typed and relational. A TypeScript `$type<T>()` annotation is not runtime validation; persisted receipts are parsed through Zod before replay.

There is no full-text search or JSON search endpoint in the current release, and no GIN index is claimed. Add an index only after defining the query and checking its plan against representative data.

## Frontend execution model

Pages and catalog reads use Server Components. Small Client Components own React Hook Form interaction and access to `sessionStorage`. Server Actions validate their inputs, retrieve authenticated state, and call the API. No database connection string or session token is exposed through client props.

Personal and capacity-sensitive API reads use `cache: "no-store"`. `React.cache` deduplicates the current-user read within a server render; it is not a shared cross-user session cache. Suspense boundaries keep request-dependent content separate from the static shell.

The reservation intent contains only the actor ID, workshop ID, quantity, and idempotency key. Its storage key includes the actor and workshop. It survives a reload in the same tab, but closing that tab or clearing browser storage is outside this recovery mechanism.

## Reading order

1. [Module boundary](decisions/0001-modular-monolith.md)
2. [Reservation transaction and retry contract](decisions/0002-reservation-transaction.md)
3. [Sessions and browser trust](decisions/0003-server-side-sessions.md)
4. [Database roles and schema](decisions/0004-postgres-boundaries.md)
5. [Interface and documentation languages](decisions/0005-interface-and-documentation.md)
