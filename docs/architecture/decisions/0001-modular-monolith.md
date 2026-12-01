# ADR 0001: Keep booking rules in a modular monolith

Status: Accepted

## Context

The first complete product path touches catalog data, user identity, inventory and reservation receipts. Most of its failure cases happen around a single database write. Splitting those writes across independently deployed services would introduce distributed failure modes before the product requires independent scaling or ownership.

The frontend has a different rendering and interaction model from the API. It benefits from a separate Next.js application without requiring the backend itself to become distributed.

## Decision

Use a pnpm workspace containing `apps/api` and `apps/web`. Organize Nest around three feature modules: `auth`, `workshops`, and `reservations`. Keep database infrastructure in its own module. Organize the web application by the same features while allowing route files to remain small composition points.

Controllers translate HTTP inputs and outputs. Services own the workflow. Focused functions implement the inventory update and request-receipt claim. Drizzle expresses concrete queries; there is no generic repository base class that hides transaction or locking behavior.

Use the frameworks' existing dependency injection, routing and validation capabilities. Add abstractions when there are real alternative implementations or repeated responsibilities. With two packages, pnpm workspace scripts provide the necessary coordination without a separate task orchestration layer.

## Consequences

- The reservation invariant can be expressed in one PostgreSQL transaction.
- Feature ownership is explicit even though the API ships as one process.
- The code exposes SQL choices to review instead of hiding them behind a universal CRUD API.
- Deploying one API instance couples its feature modules operationally; this is an accepted constraint.
- A future service extraction must move data ownership and recovery rules, not only a Nest folder.

REST matches the current operations: read a workshop, authenticate, and issue a reservation command. GraphQL would add another validation and authorization surface without solving a current client requirement.

## Revisit when

A feature needs a genuinely independent deployment, a different scaling profile, or separate team ownership, and its data boundary can tolerate asynchronous coordination.

## References

- [Nest modules](https://docs.nestjs.com/modules)
- [Next.js project structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [pnpm workspaces](https://pnpm.io/workspaces)
