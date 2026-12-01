# ADR 0003: Use revocable server-side sessions

Status: Accepted

## Context

A booking must belong to an authenticated user. The browser should be able to end a session immediately, and the API must reject later requests carrying a copied old cookie. The web application also needs to render account state without exposing a credential to client JavaScript.

## Decision

Use Nest's authentication package for credential hashing and session behavior, backed by a PostgreSQL `SessionStore` adapter. The browser receives an opaque random session token in an HttpOnly cookie; the database stores the token's hash. The account and session are resolved together when authenticating a request.

The session has an eight-hour absolute lifetime and a thirty-minute idle lifetime. Activity is persisted at a one-minute touch interval. Touching uses a conditional `UPDATE`; it cannot recreate a session deleted by a concurrent sign-out or move `last_active_at` backwards.

The session cookie policy follows the configured public origin:

| Origin     | Name                 | Attributes                                        |
| ---------- | -------------------- | ------------------------------------------------- |
| Local HTTP | `seatlab.sid`        | HttpOnly, SameSite=Lax, Path=/                    |
| HTTPS      | `__Host-seatlab.sid` | HttpOnly, Secure, SameSite=Lax, Path=/, no Domain |

The Next.js server acts as a narrow cookie bridge. It forwards only this cookie to the configured API, validates the authentication response cookie, and applies the intended browser attributes itself. It never forwards the browser's entire Cookie header. Browser storage holds reservation intent, not authentication tokens.

Server Actions are treated as callable mutation endpoints. They validate input and retrieve the current user; Nest authenticates the operation again and supplies the actor ID. Rendering a protected button or hiding a page is not an authorization control.

Sign-in normalizes the account email according to the application's case-insensitive identity policy. Password input is not trimmed or normalized. Wrong passwords, unknown accounts, and disabled accounts receive the same public error. The native hasher performs verification work for an unknown account as well, without claiming identical network timing.

## Origin and abuse controls

Next.js performs its Server Action origin checks. The Nest API has a separately configured trusted origin for browser writes. The web server sends that exact configured origin when forwarding a mutation; it does not trust a browser-supplied identity field.

Sign-in is limited per IP and normalized account. The current store is in memory. Requests forwarded by the web server share its network identity, so a public multi-user deployment needs an explicit trusted-proxy and distributed throttling design. Adding replicas does not automatically make this limit global.

## Consequences

- Sign-out deletes the server session before the web application clears its cookie.
- A stolen cookie stops authenticating new requests after its session is revoked.
- A request already authenticated before sign-out may still complete; revocation is not cancellation of in-flight work.
- Each authenticated request depends on the session store's availability.
- HttpOnly limits script access to the token but does not make XSS harmless or replace origin validation.
- Account registration, password recovery, MFA and user-visible session management are outside the current feature set.

## References

- [Nest authentication](https://docs.nestjs.com/security/authentication)
- [Nest CSRF protection](https://docs.nestjs.com/security/csrf)
- [Next.js authentication](https://nextjs.org/docs/app/guides/authentication)
- [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
