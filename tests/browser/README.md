# Browser integration

These Playwright scenarios use the actual Next.js frontend, Nest API, and PostgreSQL. Each scenario creates a dedicated user and workshop, clones the local seed password hash to avoid redundant password hashing, and removes only its own records afterward.

```sh
pnpm db:setup
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
```

Playwright starts both built applications on their normal loopback addresses. Run against the intended local environment; stop unrelated servers on ports 3000 and 3001. Outside CI, the configured runner can reuse an already running application at those URLs.

## Scenarios

1. A visitor sees the protected booking control, signs in, reserves two seats, reloads, recovers the same receipt, and signs out. Assertions compare database inventory, reservation count, receipt count, and session deletion.
2. A reservation commits, but the browser's network route deliberately discards the response. The interface enters an uncertain state, then recovers the stored receipt without consuming more seats.

Both run on a desktop profile and a mobile Chromium profile. Device emulation checks browser behavior at a mobile viewport; it is not evidence of execution on physical Android or iOS devices.

Fixtures read `.env.migration` and `.env.auth-seed` privately and reject a seed mode other than development or test. This is a test-only use of the migration credential; application requests use the restricted runtime role.

## Reports and privacy

```sh
pnpm test:browser:report
```

The HTML report is written under `reports/browser`, which Git ignores. Failure screenshots are captured, but authenticated traces are disabled because they can retain cookies and form payloads. GitHub Actions uploads only the browser report with a seven-day retention period. Do not include production credentials or real customer data in fixtures.

An optional `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` selects a locally installed Chromium binary. The default uses the Playwright-managed version installed by the command above. Any alternate binary should be identified in a verification record.

References: [Playwright fixtures](https://playwright.dev/docs/test-fixtures), [web servers](https://playwright.dev/docs/test-webserver), [network interception](https://playwright.dev/docs/network), [HTML reporter](https://playwright.dev/docs/test-reporters#html-reporter).
