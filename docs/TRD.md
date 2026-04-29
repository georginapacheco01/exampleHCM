# Technical Requirement Document

## 1. Document Purpose

This document defines the functional and technical requirements for the Time-Off Microservice. It is intended to guide implementation, testing, and future maintenance.

The service manages employee time-off requests while maintaining balance consistency with an external HCM platform. HCM is the source of truth. The local database is an optimization layer for responsiveness, auditability, and integration safety.

---

## 2. Scope

### In Scope

- Create time-off requests
- Validate requests against locally cached balances
- Confirm requests with HCM before approving
- Persist request lifecycle state locally
- Maintain a local balance cache
- Synchronize balances from HCM through a batch sync endpoint
- Expose API documentation through Swagger
- Provide automated tests with coverage enforcement

### Out of Scope

- Authentication and authorization
- Payroll integration
- Background job orchestration
- Event-driven messaging
- Multi-region deployment
- High-scale horizontal write coordination

---

## 3. Business Context

Time-off balances ultimately belong to the upstream HCM platform. This service exists to improve application responsiveness and isolate downstream consumers from direct HCM dependency, while still preserving correctness.

The core business requirement is simple but strict:

- Never approve time off unless HCM approves it
- Never let local state become more authoritative than HCM
- Never silently merge conflicting balance information

---

## 4. Functional Requirements

### 4.1 Time-Off Request Flow

The service must:

1. Accept a request containing `employeeId`, `locationId`, and `days`
2. Validate the payload at the API boundary
3. Check local balance first for fast rejection
4. Create a local `PENDING` request record
5. Call HCM synchronously
6. If HCM approves:
   - mark the request `APPROVED`
   - deduct the local balance
7. If HCM rejects or fails:
   - mark the request `FAILED`
   - do not deduct local balance

### 4.2 Balance Read Flow

The service must:

- Return a single local balance by `employeeId` and `locationId`
- Return all local balances

### 4.3 Balance Sync Flow

The service must:

1. Fetch balances from HCM in batch
2. Upsert them into the local database
3. Overwrite local values with HCM values
4. Never delete local balance records during sync
5. Log how many records were updated

---

## 5. Non-Functional Requirements

- Keep implementation simple and understandable
- Prefer synchronous request/response interactions over distributed orchestration
- Use SQLite and TypeORM for persistence
- Use NestJS modules/services/controllers in a conventional structure
- Maintain high automated test coverage
- Enforce deterministic tests with no real HCM dependency

---

## 6. Data Requirements

### Balance

- Composite primary key: `employeeId`, `locationId`
- Fields:
  - `employeeId`
  - `locationId`
  - `balanceDays`
  - `updatedAt`

### TimeOffRequest

- Primary key: UUID `id`
- Fields:
  - `id`
  - `employeeId`
  - `locationId`
  - `days`
  - `status` (`PENDING`, `APPROVED`, `FAILED`)
  - `createdAt`
  - `updatedAt`

---

## 7. API Requirements

### Endpoints

- `POST /time-off/request`
- `GET /balances`
- `GET /balances/:employeeId/:locationId`
- `POST /sync/batch`

### API Rules

- Use DTO validation on inbound payloads
- Return clean JSON response envelopes
- Use standard HTTP status codes
- Publish Swagger documentation at `/api`

---

## 8. Architecture Summary

### Chosen Design

- NestJS for API and modular service structure
- TypeORM for persistence abstraction
- SQLite for simple local persistence
- Thin controllers, business logic in services
- HCM adapter isolated in `HcmService`
- Sync logic isolated in `SyncService`

### Why This Design

This design matches the problem size. It keeps the service easy to reason about, minimizes infrastructure requirements, and supports strong testability.

---

## 9. Challenges and Risks

### 9.1 External HCM Instability

Challenge:
HCM calls can fail, reject requests, or return stale data.

Impact:
Approvals could become inconsistent or user flows could become unreliable.

Mitigation:

- synchronous HCM confirmation before approval
- one retry with bounded timeout
- explicit `FAILED` request state
- no speculative local approval

### 9.2 Local Cache Drift

Challenge:
Local balances can diverge from HCM over time.

Impact:
Users may see stale balances or pre-checks may differ from final HCM outcome.

Mitigation:

- treat HCM as authoritative
- overwrite local balances during batch sync
- keep request approval dependent on HCM response

### 9.3 Concurrency on Limited Balance

Challenge:
Two requests may race against the same balance.

Impact:
Double deduction or multiple approvals could occur.

Mitigation:

- use transactions around balance mutation
- re-check balance before final deduction
- test concurrent behavior explicitly

### 9.4 SQLite Limitations

Challenge:
SQLite has limited write concurrency and is not ideal for high-scale production workloads.

Impact:
Concurrent write behavior is narrower than a server-grade database.

Mitigation:

- acceptable for current scope and exercise constraints
- document PostgreSQL as the next upgrade path
- keep transaction boundaries explicit so migration is straightforward

---

## 10. Suggested Solution

Implement the service as a single NestJS application with four feature modules:

- `BalanceModule`
- `TimeOffModule`
- `HcmModule`
- `SyncModule`

Use the following operational model:

1. Local balance is used for quick validation
2. HCM is called before final approval
3. Local request state is persisted for traceability
4. Local balances are updated only after HCM approval
5. Batch sync overwrites local balances from HCM
6. Testing is treated as a first-class deliverable

This solution is preferred because it is conservative, testable, and proportionate to the problem.

---

## 11. Alternatives Considered

### Alternative A: Approve Locally First, Reconcile Later

Pros:

- lower request latency
- reduced dependency on HCM uptime

Cons:

- can create false approvals
- increases reconciliation complexity
- violates HCM authority model

Decision:
Rejected.

### Alternative B: Event-Driven Architecture with Queue and Worker

Pros:

- better decoupling
- easier retry orchestration at scale

Cons:

- much higher implementation and operational complexity
- unnecessary for current scope
- harder to reason about correctness in a small service

Decision:
Rejected.

### Alternative C: PostgreSQL from Day One

Pros:

- better concurrency behavior
- more realistic production storage model

Cons:

- higher setup cost
- unnecessary infrastructure for the current exercise

Decision:
Deferred. SQLite is sufficient for current scope.

### Alternative D: CQRS / Separate Read and Write Models

Pros:

- can scale read-heavy systems cleanly

Cons:

- architectural overhead without clear benefit here
- more code paths and more test surface

Decision:
Rejected.

---

## 12. Testing Strategy

### Test Philosophy

Because development is agent-assisted, the long-term value of the implementation depends heavily on test rigor. The tests must protect behavior, not just lines of code.

### Test Types

#### Unit Tests

Purpose:

- validate service behavior in isolation
- verify controller branching and response shaping
- verify HCM adapter retry, timeout, and error handling

Examples:

- insufficient balance rejection
- HCM failure handling
- sync overwrite behavior
- controller error translation

#### Integration Tests

Purpose:

- verify service behavior with real TypeORM persistence
- validate request lifecycle transitions against an in-memory or temporary SQLite database

Examples:

- full time-off request flow
- failed request does not deduct balance
- sync updates persisted balances

#### Concurrency Tests

Purpose:

- verify that limited-balance races do not approve multiple requests

Examples:

- two simultaneous requests against a two-day balance

### Why This Mix Was Chosen

- Unit tests give fast feedback and isolate business decisions
- Integration tests validate persistence behavior and module wiring
- Concurrency tests cover failure modes that pure unit tests miss

This combination is the best balance for a small service with external dependency and transactional behavior.

---

## 13. Test Deliverable Status

Current suite status:

- 15 test suites passed
- 43 tests passed
- 0 tests failed

Coverage proof from `npm run test:cov -- --runInBand`:

- Statements: `94.8%`
- Branches: `85.04%`
- Functions: `86.2%`
- Lines: `94.83%`

Configured coverage threshold:

- Branches: `85%`
- Functions: `85%`
- Lines: `85%`
- Statements: `85%`

Result:
Coverage target is currently met.

---

## 14. Deliverables

### 14.1 TRD

This document: `docs/TRD.md`

### 14.2 Code Repository

The codebase exists locally in this repository. No GitHub remote is currently configured in the workspace, so a GitHub push is not included in this deliverable.

### 14.3 Test Cases and Proof of Coverage

Available in the repository under `src/**/*.spec.ts` and through the Jest coverage report generated by:

```bash
npm run test:cov -- --runInBand
```

Coverage artifacts are written to:

- `coverage/lcov-report`
- `coverage/lcov.info`

---

## 15. Recommended Next Steps

1. Push the repository to GitHub and attach this TRD in the repo docs
2. Add global validation in `main.ts` if the API will be exercised through HTTP directly
3. Add structured logging and request correlation
4. Replace SQLite with PostgreSQL if concurrency or deployment realism becomes important
5. Add a scheduled sync trigger if operational requirements expand
