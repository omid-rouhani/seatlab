# Authentication and sessions

Nest's native authentication package supplies the session protocol, password hashing and default authentication guard. This module implements the application-specific credential lookup and PostgreSQL store.

## Boundaries

- `CredentialsService` selects only the fields required to verify credentials, invokes the native password hasher and returns public user fields.
- `SessionAuth` validates the resolved user on every protected request. A disabled account cannot keep using an existing cookie.
- `SessionStore` persists native session records through Drizzle. A single join loads both the session and its user without selecting the password hash.
- `AuthController` handles sign-in, current user and sign-out. All other routes are protected unless explicitly marked public.

Email is trimmed and lowercased by an explicit application policy. Passwords are neither trimmed nor lowercased. Invalid credentials and unknown accounts receive the same generic `401`; the native hasher also performs work for unknown accounts. Password hashes never enter public DTOs.

## Cookie contract

| Setting    | Local HTTP    | HTTPS                |
| ---------- | ------------- | -------------------- |
| Name       | `seatlab.sid` | `__Host-seatlab.sid` |
| `HttpOnly` | Enabled       | Enabled              |
| `Secure`   | Disabled      | Enabled              |
| `SameSite` | `Lax`         | `Lax`                |
| `Path`     | `/`           | `/`                  |
| `Domain`   | Omitted       | Omitted              |

The raw random browser token is never stored in PostgreSQL. The native store identifier is its SHA-256 digest encoded as base64url, which is 43 characters. The table has a separate UUIDv7 primary key.

The session expires after eight hours absolutely or 30 minutes of inactivity. Activity updates are limited to once per minute. `touchSession` uses a monotonic conditional `UPDATE`; it cannot recreate a session deleted by concurrent sign-out.

Sign-out removes the server session before the response clears its cookie. Repeated sign-out returns `204`. A request already authenticated before revocation may finish; revocation affects subsequent authentication checks.

## Browser boundary

The Next.js server forwards one allowed cookie and an exact configured `Origin` on writes. Nest's CSRF protection rejects hostile browser origins. It also applies to sign-in, preventing login CSRF. Requests without either browser-origin header remain available to non-browser tools such as Postman; they still need authentication on protected routes. An `Origin` header is not a credential.

The cookie bridge, error rendering and actor-scoped reservation intent live in [the web app](../../../web/README.md). Session secrets are never put in browser storage or included in reservation forms.

## Rate limiting

Sign-in allows 10 requests per minute per observed IP and five per normalized account identifier. Account tracker keys use a SHA-256 digest, avoiding a raw email as the key. These are process-local limits. The local BFF shares an observed IP, so this is a deliberate local-development topology, not a distributed public-ingress design.

Before a multi-instance public deployment, define the trusted proxy chain, client-IP forwarding and shared rate-limit storage. Do not trust arbitrary forwarded headers.

## Development accounts

The auth migration preserves two known reservation identities as disabled accounts. `db:seed-accounts` enables them with locally generated passwords only in development or test mode. It hashes outside a transaction, then conditionally updates only accounts without a password hash. Re-running the seed does not reset existing passwords.

There is no public sign-up, email verification, password reset or MFA enrollment flow. The session table retains the native contract's optional MFA field without advertising those workflows.

[NestJS authentication](https://docs.nestjs.com/security/authentication) · [NestJS CSRF protection](https://docs.nestjs.com/security/csrf) · [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
