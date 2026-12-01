# SeatLab web

The English booking interface for SeatLab. Next.js App Router renders the catalog on the server and uses small client components for sign-in, validation and reservation recovery.

[Project overview](../../README.md)

## Run

Complete the database and environment setup in the root README first. From the repository root:

```sh
pnpm dev:web
```

Open `http://127.0.0.1:3000`. Use the same hostname throughout the session: cookies for `127.0.0.1` and `localhost` are separate.

```sh
pnpm --filter web lint
pnpm --filter web typecheck
pnpm --filter web build
pnpm --filter web start --hostname 127.0.0.1
```

`pnpm --filter web` runs a command only in this workspace package. The development server provides Fast Refresh. Use a production build when assessing runtime behavior or performance.

## Routes

| Route                     | Responsibility                                          |
| ------------------------- | ------------------------------------------------------- |
| `/`                       | Product overview and the booking flow                   |
| `/workshops`              | Current workshop availability and account controls      |
| `/workshops/[workshopId]` | Workshop details, reservation form and receipt recovery |
| `/login`                  | Validated email/password sign-in                        |
| `/status`                 | Booking API connectivity                                |

## Boundaries

- `src/app` owns routes, page metadata and layouts.
- `src/features/auth` owns session cookies, account reads and sign-in/out actions.
- `src/features/workshops` owns catalog reads and workshop presentation.
- `src/features/reservations` owns input schemas, persistent request intent, the reservation action and its states.
- `src/components/ui` contains locally owned shadcn components built on Base UI.
- `src/lib/api.ts` is the server-only API boundary. API credentials and cookies are never passed through client props.

Server Components read the catalog and session concurrently under a Suspense boundary. `React.cache()` deduplicates a session read within a server render; it is not a shared cache of authenticated users. Availability and authenticated responses use `cache: "no-store"`.

## Environment

Create `apps/web/.env.local` through the repository setup command. The example is `apps/web/.env.example`.

| Variable       | Purpose                                                                          |
| -------------- | -------------------------------------------------------------------------------- |
| `API_BASE_URL` | Server-to-server Nest URL, normally `http://127.0.0.1:3001`                      |
| `WEB_ORIGIN`   | Exact public origin, normally `http://127.0.0.1:3000`; no trailing slash or path |

Neither variable needs a `NEXT_PUBLIC_` prefix. In a container, `API_BASE_URL` can refer to the internal API service while `WEB_ORIGIN` remains the address the browser visits. The public origin determines the cookie's Secure policy. Public deployments require HTTPS and matching API trusted-origin configuration.

## Form and session behavior

React Hook Form manages input state. Zod validates on the client for feedback and again inside every Server Action, where the input is untrusted. `useActionState` handles pending and result states. `useFormStatus` observes sign-out from a component inside its form.

Sign-in and booking require JavaScript. The page explains this when scripting is disabled. RHF forms explicitly use `method="post"` so submitting before hydration cannot put credentials in a query string.

The browser sends mutations to Next.js Server Actions. Those actions call Nest, which validates the session and authorizes the operation. The cookie bridge accepts only the configured session cookie and sets `HttpOnly`, `SameSite=Lax` and `Path=/`. HTTPS uses the `__Host-` cookie name with `Secure`. Logout clears the browser cookie only after Nest confirms revocation.

Redirects and JSX rendering stay outside `try/catch` blocks, so framework control flow and render failures are not mistaken for API errors.

## Safe retries

Before sending a reservation, the client stores a non-secret intent in `sessionStorage`: actor ID, workshop ID, quantity and idempotency key. The key is scoped to this account and workshop in the current tab. The server still derives authorization from the session, never from the actor ID in client data.

The same intent survives a reload. An uncertain result offers **Check reservation result**, which resends the same key and body. A confirmed response offers **Start a new reservation**. The form never silently replaces the key after a timeout. Corrupt or unavailable storage blocks submission, avoiding an untracked retry.

This is not a guarantee across deleted browser storage or independent new tabs. The database enforces exactly one committed reservation for a given actor, operation and idempotency key; distinct keys represent distinct requests.

## UI maintenance

The application uses the Nova/Base UI shadcn preset, semantic Tailwind CSS tokens and English LTR content. System fonts avoid network font downloads during builds. Keep interactive components at the feature boundary and use Server Components for data reads.

Use the official CLI from this package for future UI additions:

```sh
pnpm --filter web exec shadcn info
pnpm --filter web exec shadcn docs button field card
```

Inspect a component and its dependencies before adding it. Keep the upstream shadcn license notice in `docs/licenses/shadcn-MIT.txt`.
