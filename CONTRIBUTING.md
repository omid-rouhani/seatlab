# Working on SeatLab

Start with [local setup](docs/setup.md), then read the [architecture](docs/architecture/README.md) and the relevant feature README before changing a contract.

Use a short-lived branch and a Conventional Commit message. Keep a change focused on one observable outcome. The [Git workflow](docs/git-workflow.md) covers rebase, conflict resolution, review, and merge policy.

Run `pnpm verify`, the integration tests affected by the change, and `pnpm build`. Database changes need reviewed Drizzle migration SQL and explicit runtime grants. Client validation does not replace API validation or database constraints.

Never commit environment files, account passwords, cookies, database dumps, or raw authenticated HTTP traces. Use `.env.example` files to document configuration names. See [security](SECURITY.md) for reporting a vulnerability.

Original code is provided under the terms in [LICENSE](LICENSE). Third-party components retain their own notices.
