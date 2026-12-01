# Deployment and release boundaries

[Documentation index](README.md)

SeatLab currently ships a reproducible local environment and a GitHub Actions verification pipeline. It does not contain a production deployment target or automatically publish a live service.

## What the pipeline does

The `CI` workflow runs on pull requests, pushes to `main`, and manual dispatch. `Quality (ubuntu-latest)` and `Quality (windows-latest)` check formatting, lint rules, TypeScript, unit contracts, repository consistency, and commit messages (the pull request range, or the latest commit for other triggers). `Integration` creates a temporary PostgreSQL instance, applies migrations and grants, runs HTTP integration tests, builds both apps, and exercises the browser flows.

Actions are pinned to full commit SHAs. The workflow grants `contents: read`, does not persist checkout credentials, and uses newly generated test secrets. Authenticated browser traces are disabled; the browser HTML report is retained for seven days. CI deletes only its own temporary database volume at the end.

The local [verification record](verification.md) distinguishes checks already executed from checks awaiting a GitHub runner. A workflow file is not evidence that its first hosted run has succeeded.

## Conditions for a public deployment

| Boundary    | Required deployment decision                                                                                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTTPS       | Set `WEB_ORIGIN` to the exact HTTPS origin and terminate TLS at the trusted ingress. Both applications must agree on that origin.                                                                                                 |
| Network     | The current API binds to `127.0.0.1:3001`. A container deployment needs an explicit reviewed host-binding change and private service networking. Never expose the database to the public internet.                                |
| Cookies     | HTTPS uses the `__Host-seatlab.sid` cookie with `Secure`, `HttpOnly`, `Path=/`, and no `Domain`. Preserve these properties at the edge.                                                                                           |
| Credentials | Provision real users through a reviewed account workflow. Development account seeding is intentionally rejected for `NODE_ENV=production`.                                                                                        |
| Rate limits | The current throttle store is in process memory. Multiple replicas require shared limits and a verified client identity behind trusted proxies. Next.js is a BFF, so an API IP limit may see the BFF's address for several users. |
| Database    | Separate migration and runtime credentials, require encrypted transport as appropriate, size connection pools across all replicas, and verify grants after each migration.                                                        |
| Operations  | Add readiness checks, redacted structured logging, metrics, backups with tested restores, secret rotation, and a bounded session-cleanup schedule.                                                                                |
| Releases    | Choose a hosting target, artifact format, environment protection rules, and a deployment identity with limited permissions before adding a deployment job.                                                                        |

## Migration discipline

Generate a new migration from the declared schema, inspect the SQL, and apply it to an isolated database first:

```sh
pnpm db:generate
pnpm db:migrate
pnpm db:grant
pnpm db:verify
pnpm test:e2e
```

`db:grant` and `db:verify` target the local Compose service. A production release runs equivalent reviewed SQL through its deployment process; it must not copy local administrator credentials. Avoid editing a migration already applied to a shared environment. Use an additive change, deploy compatible application code, backfill if needed, and remove obsolete structures in a later release.

Reverting application code does not automatically reverse a database migration. Decide the recovery path before applying a destructive schema change. Idempotency receipts currently have no automatic retention policy; deleting them without a business rule changes the duplicate-request guarantee.

## Publishing the repository

Create an empty repository named `seatlab` under the intended GitHub account. Do not initialize a competing README, license, or `.gitignore` when pushing this existing history.

```sh
git remote add origin https://github.com/omid-rouhani/seatlab.git
git push -u origin main
```

If `origin` already exists, inspect `git remote -v` before changing it. Never force-push to solve a first-push conflict. After the first successful workflow run, configure a `main` ruleset requiring the three status checks listed above, a pull request, resolved review conversations, and no force pushes or branch deletion. For a solo-maintained showcase, requiring an approval from a second person is a separate collaboration choice.

Suggested GitHub description:

> A workshop booking case study in PostgreSQL concurrency, idempotency, and secure sessions with NestJS and Next.js.

Suggested topics: `typescript`, `nestjs`, `nextjs`, `postgresql`, `drizzle-orm`, `idempotency`, `concurrency`, `modular-monolith`, `software-architecture`, `case-study`.

## References

- [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [Repository rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
- [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting)
- [PostgreSQL backup and restore](https://www.postgresql.org/docs/18/backup.html)
