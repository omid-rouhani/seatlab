# Verification record

[Documentation index](README.md) | [Run the checks](../tests/README.md)

Verified on **2026-12-01** using the pinned project dependencies. This is an execution record for this revision, not a production performance claim or a substitute for the next CI run.

## Environment

| Component        | Executed environment                                          |
| ---------------- | ------------------------------------------------------------- |
| Operating system | Linux, x64                                                    |
| Runtime          | Node.js 26.13.0 and pnpm 12.18.0                              |
| Database         | PostgreSQL 18.7 in an isolated native cluster using SCRAM     |
| Web runtime      | Built Next.js 16.4.6 application with the real Nest API       |
| Browser          | Playwright 1.65.1 using Chromium Headless Shell 156.0.8078.79 |
| Browser profiles | Desktop Chromium and Pixel 7 emulation                        |
| Visual viewports | 1440 x 1000 and 390 x 844                                     |
| Smoke runner     | k6 2.4.0                                                      |

The alternate Chromium executable was selected through `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. The standard project and GitHub workflow use the browser managed by Playwright. Windows, Docker Desktop, Linux Docker, and the hosted GitHub workflow have not been executed in this verification environment.

## Results

| Check                             | Result    | Evidence covered                                                                                             |
| --------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------ |
| Frozen dependency installation    | Passed    | Lockfile and manifest consistency                                                                            |
| Formatting and lint               | Passed    | Prettier, API type-aware lint, web ESLint                                                                    |
| TypeScript                        | Passed    | API, web, browser fixtures and Playwright configuration                                                      |
| Tooling unit tests                | 5 passed  | Matching secrets, no overwrite, partial configuration refusal, concurrency exclusion, failed-write cleanup   |
| API unit tests                    | 7 passed  | Health contract and credential-safe error handling                                                           |
| API integration                   | 28 passed | HTTP validation, reservations, contention, replay, rollback, session expiry, revocation, CSRF and throttling |
| Browser integration               | 4 passed  | Two real booking scenarios on desktop and mobile profiles                                                    |
| SSR HTTP checks                   | 10 passed | Metadata, English markup, POST form semantics, real catalog/details, missing IDs, status and outage behavior |
| Nest and Next production builds   | Passed    | Both build commands complete                                                                                 |
| Fresh database migrations         | Passed    | Three migrations, five application tables                                                                    |
| Repeatable seeding                | Passed    | Existing inventory and password hashes preserved                                                             |
| Runtime privilege gate            | Passed    | Correct role accepted; administrator and excessive column privileges rejected                                |
| Husky installation error handling | Passed    | A simulated Git configuration failure returns a nonzero exit code                                            |
| Postman source checks             | Passed    | Both JSON files and 23 script blocks parse; 15 requests present                                              |
| Health smoke                      | Passed    | 40 requests, 80 assertions, no failed requests                                                               |

## Authenticated browser scenarios

The first scenario opens a guest workshop, follows the sign-in control, authenticates a fixture account, reserves two seats, reloads the page, retrieves the same receipt, and signs out. Database assertions confirm one reservation, one receipt, the expected remaining capacity, and removal of the server-side session.

The second scenario deliberately drops a response after the server has committed a reservation. The interface enters an uncertain state. Retrying the preserved intent returns the existing receipt, and the database still contains one reservation with only one capacity debit.

Each scenario uses its own account and workshop and removes only its fixture records. Desktop and mobile here refer to browser profiles, not physical devices.

## Rendered interface

The home and sign-in pages were inspected at both visual viewports. Page identity, meaningful content, anchor navigation and hydrated invalid-form feedback passed. No horizontal overflow, framework error overlay, relevant browser warning, console error, or uncaught page error was observed during those checks. The inspection found no clipped text, overlapping controls, or hidden form actions at these sizes.

## Smoke observation

The bounded health run used one virtual user for 20 seconds. It completed 40 requests with zero failures and a measured p95 request duration of **12.54 ms** in this local environment. The configured example gate was `p(95)<500`.

The health route does not query PostgreSQL. These observations do not establish booking throughput, database performance, a cold-start budget, or a production service-level objective. No load-capacity study was performed. See the [smoke README](../tests/performance/README.md) for the metric definitions and limitations.

## Reproduce

```sh
pnpm install --frozen-lockfile
pnpm setup:local
pnpm db:setup
pnpm verify
pnpm test:e2e
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
```

With the API running in another terminal and k6 installed:

```sh
pnpm test:smoke
```

## Remaining boundaries

- The Postman application and collection runner were not executed; the equivalent HTTP behaviors were exercised by automated tests.
- The Docker configuration and Windows setup commands are provided, but their platform-specific execution awaits a local or hosted runner.
- GitHub Actions and repository rulesets require the repository to exist and the first workflow run to complete. No successful remote status badge is claimed before that run.
- Browser coverage is Chromium-only. Mobile emulation does not cover Safari, Firefox, physical-device keyboards, or every assistive technology.
- No public deployment, external payment, messaging broker, or production benchmark is part of this revision.
