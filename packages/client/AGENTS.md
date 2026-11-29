# Client Guide (`@errant/client-ts`)

React 19 + Vite 8 + TypeScript strict web application using React Router 7, Zustand 5, SCSS Modules, and i18next.

## Directory Structure

- `src/api/` — HTTP request functions (`*-api.ts`), shared fetch/hook utilities (`api-utils.ts`), and `ApiError` (`api-error.ts`)
- `src/common/` — App-wide config (`config.ts`), theme tokens (`theme.ts`), reusable components (`components/`), Zustand stores (`state/`), global SCSS (`styles/`), and `SessionGate`
- `src/pages/<feature>/` — Feature pages, feature-local components, helpers (`*-utils.ts`), and `.module.scss` stylesheets
- `public/locales/en.json` — Translation dictionary loaded by `i18next`

Keep feature-specific logic out of `src/common/`. Shared components must remain decoupled from individual pages.

## API & Realtime

- **HTTP requests**: Define endpoint functions in `src/api/<domain>-api.ts` using `getJson` and `postJson` from `src/api/api-utils.ts`, typed with DTOs imported from `@errant/shared`.
- **Hooks**: Consume API functions via `useApiRequest` from `src/api/api-utils.ts`. Do not introduce TanStack Query.
- **Auth & headers**: `apiFetch` sends `credentials: "include"` for cookie-based sessions, and `postJson` automatically attaches `X-Errant-Request: 1` and `Content-Type: application/json`.
- **Errors**: Surface API errors with `AppError` (`src/common/components/app-error.tsx`), using translation keys returned in `ApiError[]`.
- **Expedition WebSocket**: Real-time movement uses the native WebSocket wrapper in `src/pages/expedition/expedition-hub.ts`.

## State, Routing, Styling & i18n

- **State**: Global client state uses Zustand (`src/common/state/user-store.ts`). Never mutate store state directly; read state via selectors.
- **Routing**: Routes are declared in `src/app-component.tsx` using constants from `routes` (`src/common/config.ts`). Authenticated routes are wrapped in `ProtectedRoute`. Navigate with `useNavigate()` rather than mutating `window.location`.
- **Gameplay route transitions**: `/explore`, `/expedition`, and `/battle` redirect based on server state (`battleId !== null` → `/battle`, `errors.notInBattle` → `/expedition`, `errors.expeditionNotStarted` → `/explore`).
- **Styling**: Use SCSS Modules (`*.module.scss`) with shared tokens from `src/common/styles/variables.scss` and `mixins.scss`, or JS tokens from `src/common/theme.ts`. Avoid hardcoded hex colors in components.
- **i18n**: Use `useTranslation()` from `react-i18next` with dot-notation keys (e.g., `errors.unknown`) backed by `public/locales/en.json`. Avoid hardcoded user-facing copy.
- **Linter notes**: `oxlint` enforces `react/rules-of-hooks` (`react/exhaustive-deps` and `react/set-state-in-effect` are intentionally allowed).

## Keeping This Guide Current

Proactively add, update, or remove rules in this file whenever client architecture, libraries, styling/state patterns, or conventions change — even without explicit instruction. Keep entries concise and accurate.
