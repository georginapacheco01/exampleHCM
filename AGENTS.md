# AGENTS.md

## Purpose

This service owns time-off balances and balance synchronization behavior for the Time-Off domain.
HCM is the source of truth. This service may cache, expose, and reconcile data, but it must not invent business truth that conflicts with HCM.

## Architecture Principles

- Keep the service modular, boring, and easy to reason about.
- Use NestJS modules, controllers, services, and repositories in a conventional way.
- Use SQLite with TypeORM only. Do not introduce additional databases, event buses, or caches unless explicitly required.
- Prefer synchronous request/response flows and scheduled reconciliation jobs over distributed patterns.
- Do not add Kafka, CQRS, saga orchestration, or eventual-consistency abstractions for local service logic.
- Keep domain rules in services. Controllers orchestrate HTTP only. Repositories persist only.
- Design for idempotent sync operations. Replaying the same HCM payload must not corrupt balances.
- Optimize for correctness and clarity before flexibility.

## Coding Guidelines

- Use strict TypeScript and explicit DTOs for all external inputs and outputs.
- Keep files small and responsibilities narrow. If a class becomes hard to explain, split it.
- Prefer simple service methods over generic frameworks or deep inheritance.
- Avoid premature abstractions. Duplicate small pieces of code until a clear pattern exists.
- Use TypeORM entities and transactions deliberately; do not hide persistence behind unnecessary wrappers.
- Log meaningful sync decisions, mismatches, and failures. Do not log secrets or full sensitive payloads.
- Name methods by business intent, for example `syncBalance`, `reconcileEmployeeBalance`, `markSyncFailed`.

## Testing Requirements

- Follow test-driven development for all non-trivial changes.
- New business logic must ship with unit tests first or alongside implementation.
- Every controller endpoint must have e2e coverage for happy path and failure path.
- Every sync and reconciliation rule must have unit tests covering duplicate events, stale HCM data, missing employees, and invalid balances.
- Keep coverage high: target 90%+ lines and branches for service-layer logic.
- Bug fixes must include a regression test.
- Tests must be deterministic and isolated. No network calls in automated tests.

## HCM Inconsistency Rules

- HCM wins on canonical balance values unless a documented local override rule exists.
- If HCM data is missing, malformed, or contradictory, do not guess. Mark the record as needing reconciliation and keep the last known valid state.
- Never silently overwrite a valid local record with an invalid HCM payload.
- Treat sync operations as idempotent. The same upstream state must produce the same persisted result.
- Record enough audit context to explain why a balance changed, was rejected, or was flagged.
- Prefer explicit status fields such as `synced`, `pending_reconciliation`, and `sync_failed` over ambiguous booleans.
- When timestamps conflict, prefer the newest trusted HCM record; if trust cannot be established, flag for reconciliation instead of merging.

## API Design Conventions

- Keep APIs resource-oriented and explicit.
- Return stable DTOs only; never expose TypeORM entities directly.
- Use consistent response shapes and standard HTTP status codes.
- Make mutation endpoints idempotent where practical, especially sync endpoints.
- Support traceable reconciliation workflows with clear error codes and actionable messages.
- Do not leak internal implementation details such as ORM errors to clients.
- Prefer endpoints that reflect business actions clearly, for example `POST /v1/time-off-balances/sync`.

## Non-Goals

- No distributed messaging infrastructure.
- No CQRS read/write split.
- No speculative abstraction for future multi-region or multi-database support.
- No overengineering in the name of scalability without a present requirement.
