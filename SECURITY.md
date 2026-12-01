# Security model

[Project overview](README.md) | [Session decision](docs/architecture/decisions/0003-server-side-sessions.md)

SeatLab demonstrates a bounded booking workflow with seeded local accounts. Its controls are described below so a reviewer can inspect their implementation and limits. This document is not a claim of independent security certification or complete public-deployment readiness.

## Trust boundaries and controls

| Concern                | Current control                                                     | Important boundary                                                               |
| ---------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| User identity          | Nest resolves a server-side session and supplies the actor ID       | Client-provided actor IDs are never authoritative                                |
| Credential storage     | Native password hashing and hashed session-token identifiers        | Database credentials and development passwords remain private environment values |
| Browser credentials    | HttpOnly cookie; Secure and `__Host-` prefix on HTTPS               | HttpOnly does not prevent an injected script from issuing requests               |
| Cross-origin writes    | Next Server Action origin checks and Nest trusted-origin validation | Non-browser clients are not prevented from choosing their own headers            |
| Credential guessing    | Per-account and per-IP sign-in throttles, generic public errors     | Counters are process-local; BFF traffic shares a network identity                |
| Input handling         | Strict Zod schemas and database constraints                         | TypeScript alone is not runtime validation                                       |
| SQL injection          | Drizzle parameters and fixed query structure                        | Identifiers or raw SQL assembled from future user input need separate review     |
| Duplicate reservations | Scoped unique key and receipt in the business transaction           | Different keys can represent different reservations                              |
| Overselling            | Conditional inventory update in PostgreSQL                          | All future inventory writers must respect the same invariant                     |
| Privilege separation   | Administration, migration and runtime roles                         | Database role separation does not replace per-user authorization                 |
| Error disclosure       | Generic unexpected errors; no driver parameter logging              | Operational diagnostics need a separate redacted design before expansion         |

Account and reservation responses omit password hashes and session tokens. Next forwards only the designated session cookie to a fixed API endpoint. Authentication responses and reservation receipts are marked `no-store`.

## Current limits

- The included accounts and seed process are for development and testing. There is no public registration, recovery, MFA, or administrative account-management flow.
- Sign-in rate limits use memory in one API process. A public deployment needs a reviewed client-IP trust model, shared limits when replicated, and protection against expensive password-verification traffic.
- Session revocation affects subsequent authentication checks. A mutation already authorized before sign-out can still complete.
- Session cleanup removes expired records in bounded batches. There is no automatic scheduler or idempotency-receipt retention policy.
- The runtime role does not use PostgreSQL row-level security. Authorization is enforced in the API.
- User-visible capacity can become stale immediately after a read. The reservation write is authoritative.
- There is no payment integration, webhook ingestion, upload pipeline, or third-party event consumer in the current attack surface.
- Local HTTP is supported only for the loopback development environment. Public deployment requires HTTPS and the operational steps in [deployment considerations](docs/deployment.md).

## Handling local credentials

Run the local setup helper to create independent credentials. Keep generated `.env` files, populated Postman environments, cookies, database dumps and provider keys out of commits and public issues. Example environment files contain structure, not usable shared passwords.

The application seed does not reset an existing account's password when it is run again. Replacing a local environment value therefore does not rotate a password already stored in PostgreSQL; changes require an explicit maintenance operation.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting feature if it is enabled for the repository. Otherwise, contact the maintainer through the [GitHub profile](https://github.com/omid-rouhani) to arrange a private reporting channel before sharing sensitive details.

Include the affected revision, prerequisites, reproduction steps, expected behavior, and impact. Use synthetic accounts and redact passwords, cookies, connection strings and private user data. Do not put an active exploit or credential in a public issue.

## Design references

- [OWASP authentication guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP SQL injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [Nest authentication](https://docs.nestjs.com/security/authentication)
- [Next.js data security](https://nextjs.org/docs/app/guides/data-security)
