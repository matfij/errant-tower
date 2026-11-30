# Server Guide (`@errant/server`)

Fastify 5 + TypeScript ESM backend using MongoDB 7, Zod 3, `@fastify/cookie`, `@fastify/cors`, `@fastify/websocket`, and Resend.

## Architecture

Layered DDD structure with unidirectional flow:

`Routes / Hub (src/orchestrator/*-routes.ts, expedition-hub.ts)`
→ `Orchestrator (src/orchestrator/*-orchestrator.ts)`
→ `Domain Service (src/domains/<domain>/*-service.ts)`
→ `Repository / Registry (src/domains/<domain>/*-repository.ts, *-registry.ts)`

- **Routes & WebSocket Hubs** (`src/orchestrator/`): Define HTTP routes / WS handlers, authenticate requests via `AuthSessionService`, parse/validate payloads with Zod via `RequestBodyService.parse`, delegate to an orchestrator, and map entities to `@errant/shared` response DTOs. Keep business logic out of routes.
- **Orchestrators** (`src/orchestrator/`): Coordinate workflows across multiple domain services. Domain services do not exchange data directly with each other — cross-domain coordination belongs in an orchestrator.
- **Domain Services** (`src/domains/<domain>/`): Encapsulate business rules for a single domain, enforce ownership (`userId`), and must not contain HTTP-specific concerns.
- **Repositories** (`src/domains/<domain>/`): Extend `MongoRepository<T>` (`src/db/mongo-repository.ts`). Expose persistence operations only — no business logic and no index creation in constructors.
- **Static Game Data** (`src/domains/<domain>/data/` & `*-registry.ts`): Static definitions (items, skills, enemies, floors) live in domain `data/` folders and are accessed through registries.

## Wiring, Persistence & Transactions

- **Manual DI**: Repositories and MongoDB indexes are created at startup in `MongoConnector.connect` (`src/db/mongo-connector.ts`). Services, orchestrators, routes, and hubs are instantiated and registered in `buildApp` (`src/app.ts`).
- **Entities**: Use string `id` on entity types (`MongoRepository` maps `id` ↔ MongoDB `_id`). Store timestamps as Unix epoch milliseconds (`number`).
- **Transactions**: Use `@transactional` (or `TransactionService.run`) from `src/db/transaction-service.ts` on orchestrator methods that perform multi-collection writes. `MongoRepository` automatically picks up the active `ClientSession` from `AsyncLocalStorage`.
- **Expedition session cache**: `ExpeditionSessionManager` (`src/domains/expedition/expedition-session.ts`) caches ongoing `ExpeditionEntity` state in memory during WebSocket movement (`ExpeditionMoveOrchestrator` serializes per-user move/disconnect work). Any HTTP or orchestrator read/write to an ongoing expedition (`ExpeditionService`, `BattleOrchestrator`) must persist to MongoDB and keep `ExpeditionSessionManager` synchronized (`peek` / `persist` / `remove`) so WS and HTTP state never diverge.
- **ESM imports**: Include `.ts` file extensions on relative imports (e.g., `import { HttpError } from "../common/http/errors.ts";`).

## Security & Error Handling

- **Auth**: Session cookies are managed by `AuthCookieService` / `AuthSessionService`. Protected routes call `this.authSessionService.requireUser(request, reply)`.
- **Mutation guard**: `MutationGuardService` (`src/common/http/guard.ts`) requires `X-Errant-Request: 1` and `Content-Type: application/json` on all non-safe HTTP methods.
- **Errors**: Throw `HttpError` (`src/common/http/errors.ts`) with an i18n translation key (e.g., `new HttpError("errors.notInBattle")`). Unhandled errors are logged via `LogService` and returned as `errors.fatal` (500) by the global error handler in `src/app.ts`.

## Keeping This Guide Current

Proactively add, update, or remove rules in this file whenever server architecture, tooling, persistence patterns, or conventions change — even without explicit instruction. Keep entries concise and accurate.
