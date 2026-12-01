# Verification boundaries

| Suite                          | Command             | What it proves                                                                                  |
| ------------------------------ | ------------------- | ----------------------------------------------------------------------------------------------- |
| Tooling and API unit contracts | `pnpm test:unit`    | Configuration safety and focused application contracts without a database                       |
| API integration                | `pnpm test:e2e`     | Real Nest HTTP behavior against PostgreSQL, including concurrency and session boundaries        |
| Browser integration            | `pnpm test:browser` | The built Next.js interface, authenticated actions, reload recovery, and lost-response handling |
| Health smoke                   | `pnpm test:smoke`   | A bounded liveness check and an example latency threshold                                       |

Run `pnpm db:setup` before integration checks, and `pnpm build` before browser checks. Tests use the local configuration; never point this checkout's migration credentials at production.

See [API fixtures](../apps/api/test/README.md), [browser checks](browser/README.md), [smoke test](performance/README.md), and the [executed verification record](../docs/verification.md).
