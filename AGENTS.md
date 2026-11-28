# Errant Tower — Agent Guide

Errant Tower is an old-school dark-fantasy browser RPG built as a TypeScript pnpm monorepo. The project is in rapid development — API contracts, DB schemas, and temporary stubs evolve quickly.

## Monorepo Layout

| Package               | Name                 | Purpose                                                                                   |
| --------------------- | -------------------- | ----------------------------------------------------------------------------------------- |
| `packages/shared`     | `@errant/shared`     | Shared API DTOs, domain enums, and TypeScript contracts (re-exported from `src/index.ts`) |
| `packages/server`     | `@errant/server`     | Fastify 5 HTTP + WebSocket API backed by MongoDB and Resend                               |
| `packages/client`     | `@errant/client-ts`  | React 19 + Vite 8 web client                                                              |
| `packages/map-editor` | `@errant/map-editor` | Standalone React 19 + Vite tool for authoring floor tile CSV maps                         |

Package-specific architecture and rules live in [packages/server/AGENTS.md](packages/server/AGENTS.md) and [packages/client/AGENTS.md](packages/client/AGENTS.md).

## Commands

Run from the repository root (`pnpm@11.17.0`):

- `pnpm build` — type-check and build all workspace packages
- `pnpm lint` — run `oxlint` across the workspace
- `pnpm format` — format all files with `oxfmt`
- `pnpm --filter @errant/server start` — run the API server in watch mode (`tsx watch`)
- `pnpm --filter @errant/client-ts start` — run the client Vite dev server
- `pnpm --filter @errant/map-editor start` — run the map editor dev server

## Global Conventions

- **TypeScript strict mode**: `strict`, `noUnusedLocals`, and `noUnusedParameters` are enabled in `tsconfig.base.json`. Avoid `any`; use `unknown` only when intentional.
- **Function style**: `oxlint` enforces `func-style: expression` and `prefer-arrow-callback` — prefer `const fn = (...) => ...` over `function` declarations (except class methods).
- **Formatting**: Managed by `oxfmt` (`.oxfmtrc.json`: 4 spaces, CRLF, 110 char print width, trailing commas, sorted imports). Run `pnpm format` instead of hand-formatting.
- **Shared contracts**: Define cross-boundary request/response types and domain enums in `packages/shared/src/`, re-export them from `packages/shared/src/index.ts`, and import from `"@errant/shared"` (do not use relative paths into `packages/shared/src/`).
- **File naming**: Use `kebab-case` for files and directories.
- **Keep it pragmatic**: Promote Locality of Behavior, simple abstractions, and unidirectional data flow. Avoid speculative abstractions, hypothetical concurrency/locking machinery, or accessibility (ARIA/a11y) boilerplate unless explicitly requested.

## Verification

There is no automated test suite yet. Before finishing any code change, run and ensure clean results for:

1. `pnpm build`
2. `pnpm lint`
3. `pnpm format` (when formatting changed files)

## Keeping This Guide Current

Proactively add, update, or remove rules in this file (and package `AGENTS.md` files) whenever project tooling, commands, structure, or conventions change — even without explicit instruction. Keep entries concise and accurate.
