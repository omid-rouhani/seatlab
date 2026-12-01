# Documentation

[Project overview](../README.md) | [معرفی فارسی](../README.fa.md)

SeatLab is organized around one complete booking path: browse, authenticate, reserve, recover an uncertain result, and sign out. These documents explain how that path is implemented and what its guarantees depend on.

## Start and operate

| Document                                   | What it covers                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| [Local setup](setup.md)                    | Windows and Linux, tool versions, Docker, environment files, migrations and first run |
| [API application](../apps/api/README.md)   | Nest modules, validation, database access and development commands                    |
| [Web application](../apps/web/README.md)   | Server and client boundaries, cookie forwarding, forms and reservation recovery       |
| [PostgreSQL](../infra/postgres/README.md)  | Roles, grants, migrations, maintenance SQL and isolated experiments                   |
| [Postman](postman/README.md)               | Sign-in, reservation replay, conflicting input, sign-out and copied-cookie checks     |
| [Deployment considerations](deployment.md) | Environment and operational requirements before a public deployment                   |

## Understand the design

| Document                                             | What it covers                                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| [Architecture](architecture/README.md)               | System topology, module ownership, transaction flow and data model             |
| [Decision records](architecture/decisions/README.md) | The problem behind each major choice and the tradeoffs it creates              |
| [API contract](api-contract.md)                      | Routes, validation, response examples and retry rules                          |
| [Security model](../SECURITY.md)                     | Trust boundaries, controls, current limits and responsible reporting           |
| [Future directions](future-directions.md)            | Explicitly unimplemented extensions and the conditions that would justify them |

## Change and verify

| Document                                      | What it covers                                                             |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| [Git workflow](git-workflow.md)               | Feature branches, meaningful commits, reviews, conflicts and quality gates |
| [Verification record](verification.md)        | Executed checks, environment, outcomes and remaining verification limits   |
| [Third-party notices](THIRD-PARTY-NOTICES.md) | Attribution for bundled component source and dependency notices            |

The code and generated migrations define the current behavior. Decision records capture why that behavior was chosen; changes that alter a guarantee should update the relevant record and its regression test together.
