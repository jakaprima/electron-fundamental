# Session 03: api-integration

**Date:** 2026-07-14 · **Phase:** execute

## Done

- Added `TokenManager.logout(revoke)` to `token-manager.ts` via TDD (not in the original checklist, but required so `auth.handler.ts` could revoke the refresh token server-side without exposing it outside the module) — revokes via the passed callback, then always clears local/persisted state even if the callback rejects (e.g. API unreachable). 3 new tests, RED confirmed then GREEN.
- Added `AUTH_REGISTER`/`AUTH_LOGIN`/`AUTH_LOGOUT`/`AUTH_GET_SESSION` to `electron/ipc/channels.ts`.
- Created `electron/services/auth/runtime.ts`: lazy singleton wiring for the shared `TokenManager`/`ApiClient` instances (tied-knot construction — `TokenManager`'s `refreshApi` calls back into `ApiClient.refresh` without a literal circular import), so `auth.handler.ts` and Phase 4's `tasks.handler.ts` can reuse the same in-memory token state.
- Created `electron/ipc/handlers/auth.handler.ts`: register/login/logout/get-session handlers, zod-validating renderer input and wrapping validation failures as `ApiError('VALIDATION_ERROR', ...)`. `get-session` calls `tokenManager.restoreSession()` then `apiClient.me()`, falling back to `unauthenticated` on any failure. Registered in `ipc/index.ts`.
- Exposed all four methods in `electron/preload/api/expose.ts` and `src/preload.d.ts`.
- Created `src/core/errors/ipc-error.ts`: `parseIpcError()` (regex `[CODE] message` extractor, tolerant of Electron's IPC error-message wrapping) and `toFriendlyMessage()` (maps `ApiErrorCode` → user-facing text, generic fallback).
- Wrote `src/tests/authStore.test.ts` (RED first, 10 tests, stubbed `window.electronAPI` via `vi.stubGlobal`) covering: initial `loading` state, `checkSession` success/unauthenticated/IPC-rejection-fallback, `login`/`register` success/failure (friendly error, `isSubmitting` toggling, status untouched by a failed attempt), and `logout` always clearing local state even when the IPC call itself rejects.
- Implemented `src/application/stores/authStore.ts` (GREEN) — zustand store mirroring `apiStatusStore.ts`'s pattern; `status`/`user`/`error`/`isSubmitting` state, `checkSession`/`login`/`register`/`logout` actions.
- Created `src/presentation/components/AuthForm.tsx` (login/register toggle, inline styles matching `ApiStatusBanner.tsx`'s existing convention) and wired a session gate into `App.tsx`: loading state, `AuthForm` while unauthenticated, signed-in view + logout button while authenticated.

## Next

Phase 3's live-demo item is user-run (`npm run dev` here + `electron-api` running): register → login → restart app (session should restore) → logout. Not required to unblock Phase 4 — same precedent as Phase 1's live-demo item, which is also still open. After that (or independently), next `/resume api-integration` starts **Phase 4 — Tasks vertical slice**.

## Blockers

- none

## Files touched

- `src/tests/token-manager.test.ts` (3 new tests for `logout()`)
- `electron/services/auth/token-manager.ts` (`logout()` method)
- `electron/ipc/channels.ts` (4 new channels)
- `electron/services/auth/runtime.ts` (new)
- `electron/ipc/handlers/auth.handler.ts` (new)
- `electron/ipc/index.ts` (register auth handlers)
- `electron/preload/api/expose.ts` (4 new exposed methods)
- `src/preload.d.ts` (4 new type signatures)
- `src/core/errors/ipc-error.ts` (new)
- `src/tests/authStore.test.ts` (new)
- `src/application/stores/authStore.ts` (new)
- `src/presentation/components/AuthForm.tsx` (new)
- `src/presentation/App.tsx` (session gate)
- `docs/TASKS/api-integration/checklist.md` (Phase 3 items checked, live demo left open)

## Verify results

- `npx vitest run`: **42/42 passing** (4 test files — schemas, http-client, token-manager, authStore).
- `npx tsc --noEmit -p tsconfig.node.json`: clean.
- Renderer typecheck (scratch config bypassing this repo's pre-existing `tsconfig.json` project-reference/`composite` gap, unrelated to this session's changes): clean except 4 pre-existing errors in `src/core/env.ts` (`import.meta.env` — predates this module, not touched this session).
- No live UI walkthrough this pass (no browser/Electron driving tool available in this environment) — flagged above as the user's next step, per this repo's `CLAUDE.md` guidance to say explicitly when a UI change can't be verified in-browser.
