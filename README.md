# Time-Off Microservice

## Overview

This service manages employee time-off requests and maintains balance consistency with an external HCM system.

The HCM system is the source of truth. This service maintains a local cache to optimize performance and user experience.

---

## Features

* Create time-off requests
* Validate against local balance
* Confirm with HCM before approval
* Maintain local balance cache
* Sync balances via batch endpoint
* Handle failures and inconsistencies defensively

---

## Tech Stack

* NestJS
* TypeORM
* SQLite
* Jest (testing)
* Swagger


---

## Architecture

See `docs/architecture.md` for full details.

Key ideas:

* HCM is authoritative
* Local state is a cache
* Requests are only approved after HCM confirmation
* Batch sync ensures eventual consistency

---

## Project Structure

```text
src/
├── app.controller.spec.ts
├── app.controller.ts
├── app.module.ts
├── app.service.ts
├── balance/
│   ├── balance.controller.ts
│   ├── balance.module.ts
│   ├── balance.service.ts
│   └── dto/
│       └── balance-query.dto.ts
├── entities/
│   ├── balance.entity.ts
│   └── time-off-request.entity.ts
├── hcm/
│   ├── hcm.controller.ts
│   ├── hcm.module.ts
│   └── hcm.service.ts
├── main.ts
├── sync/
│   ├── sync.controller.ts
│   ├── sync.module.ts
│   └── sync.service.ts
└── time-off/
│     ├── dto/
│     │   └── create-time-off-request.dto.ts
│     ├── time-off.controller.ts
│     ├── time-off.module.ts
│     ├── time-off.service.spec.ts
│     └── time-off.service.ts
test/
├── unit/
│   ├── balance/
│   │   └── balance.service.spec.ts
│   ├── time-off/
│   │   └── time-off.service.spec.ts
│   ├── hcm/
│   │   └── hcm.service.spec.ts
│   └── sync/
│       └── sync.service.spec.ts
│
├── integration/
│   ├── balance/
│   │   └── balance.controller.spec.ts
│   ├── time-off/
│   │   └── time-off.controller.spec.ts
│   ├── hcm/
│   │   └── hcm.controller.spec.ts
│   └── sync/
│       └── sync.controller.spec.ts
│
├── e2e/
│   ├── app.e2e-spec.ts
│   ├── balance.e2e-spec.ts
│   ├── time-off.e2e-spec.ts
│   ├── hcm.e2e-spec.ts
│   └── sync.e2e-spec.ts
│
└── concurrency/
    ├── balance.concurrent.spec.ts
    ├── time-off.concurrent.spec.ts
    └── sync.concurrent.spec.ts
```

---

## Getting Started

### Install dependencies

```bash
npm install
```

### Run the service

```bash
npm run start:dev
```

### Run tests

```bash
npm run test
```

### Run coverage

```bash
npm run test:cov
```

---

## API Endpoints

### Create Time-Off Request

`POST /time-off/request`

Request:

```json
{
  "employeeId": "E1",
  "locationId": "L1",
  "days": 2
}
```

---

### Get Balance

`GET /balances/:employeeId/:locationId`

---

### Trigger Batch Sync

`POST /sync/batch`

---

## Testing Strategy

This project emphasizes strong test coverage.

Test types:

* Unit tests (mock HCM)
* Integration tests (DB + services)
* Concurrency tests
* Sync tests

Coverage target:

* Minimum 85%

---

## Mock HCM

A mock HCM server is used for testing.

Features:

* In-memory balances
* Rejects insufficient balance
* Simulates random failures

---

## Limitations

* Not horizontally scalable
* No background job processing
* No authentication
* Limited observability

---

## Future Improvements

* Replace SQLite with PostgreSQL
* Add retry queue for failed HCM calls
* Introduce metrics and logging

---
