# Architecture Overview

## 1. Purpose

This service manages time-off requests while ensuring consistency with an external HCM system, which is the source of truth for employee balances.

The system must:

* Provide fast feedback to users
* Prevent invalid time-off requests
* Stay consistent with HCM despite external updates

---

## 2. High-Level Design

Components:

* API Layer (NestJS controllers)
* Domain Services (business logic)
* Persistence Layer (SQLite via TypeORM)
* HCM Integration Layer (external API adapter)
* Sync Layer (batch reconciliation)

---

## 3. Data Model

### Balance

Represents the locally cached balance.

Fields:

* employeeId (string, PK)
* locationId (string, PK)
* balanceDays (integer)
* updatedAt (datetime)

---

### TimeOffRequest

Represents a request lifecycle.

Fields:

* id (UUID)
* employeeId
* locationId
* days
* status: PENDING | APPROVED | FAILED
* createdAt
* updatedAt

---

## 4. Core Flows

### 4.1 Time-Off Request

1. Validate input
2. Fetch local balance
3. Reject if insufficient
4. Create request (PENDING)
5. Call HCM API
6. If success:

   * Mark APPROVED
   * Deduct local balance
7. If failure:

   * Mark FAILED

Key invariant:

* Local balance is only updated after HCM approval

---

### 4.2 Batch Sync

1. Fetch all balances from HCM
2. Upsert into local database
3. Overwrite existing balances

Key invariant:

* HCM always overrides local state

---

## 5. Consistency Model

* Local database is eventually consistent with HCM
* HCM is always authoritative
* System favors correctness over availability

Failure strategy:

* If HCM fails → request fails
* No speculative approvals

---

## 6. Concurrency Strategy

* Use database transactions for balance updates
* Prevent double deduction
* Ensure only one request succeeds when balance is limited

---

## 7. HCM Integration

The HCM adapter is responsible for:

* Making HTTP requests
* Handling retries
* Enforcing timeouts (2 seconds)
* Normalizing responses

Endpoints expected:

* POST /apply-timeoff
* GET /balances

---

## 8. Tradeoffs

### Simplicity vs Scalability

* SQLite chosen for simplicity
* Not suitable for high concurrency environments

### Synchronous vs Asynchronous

* Synchronous calls simplify reasoning
* Adds latency but avoids eventual inconsistency bugs

### No Event-Driven Architecture

* Reduces complexity
* Acceptable for current scope

---

## 9. Future Improvements

If scaling is required:

* Replace SQLite with PostgreSQL
* Add message queue for async processing
* Add observability (metrics, tracing)

---
