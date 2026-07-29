# Session 01: auth

**Date:** 2026-07-13 · **Phase:** execute

## Done

- Bootstrapped the `.claude` pointer-chain docs (`docs/PROJECT_STATE.md`, `docs/MODULE_INDEX.md`, `docs/QUEUE.md`) pointing at the pre-existing `docs/PLAN.md` (kept as-is, not force-migrated).
- Implemented `docs/PLAN.md` step 7: RBAC permissions matrix + `requirePermission` middleware + `authenticate` middleware, TDD RED→GREEN.
  - `src/modules/rbac/permissions.ts` — `Permission` union scoped to this project (`tasks:create/read/update/delete/view_all`, `users:manage` — nextjs-basic's commerce permissions dropped per plan), `ROLE_PERMISSIONS` (USER < MANAGER < ADMIN), `hasPermission`/`hasAnyPermission`, ported from `nextjs-basic/src/modules/rbac/permissions.ts`.
  - `src/modules/rbac/require-permission.middleware.ts` — Express middleware factory; 401 if `req.user` unset, 403 if role lacks the permission.
  - `src/middleware/authenticate.ts` — composition-level middleware (per plan's layering rule, imports the auth module); verifies `Bearer` JWT via `TokenService.verifyAccessToken`, populates `req.user`.
  - `src/shared/http/types.ts` — `AuthenticatedUser` type + `Express.Request.user` declaration merge. Kept `role` as an inline `'USER'|'MANAGER'|'ADMIN'` literal (not an import of the module's `UserRole` type) so `shared/` stays module-agnostic per `.claude/rules/architecture.md` ("shared/ never imports from modules/") while still structurally matching `UserRole` — no cast needed at call sites.

## Next

Plan step 8: `src/modules/auth/schemas/auth.schema.ts` (zod register/login/refresh schemas), `src/modules/auth/routes/auth.routes.ts`, a first-pass `src/app.ts` (`createApp(deps)` factory, no `.listen()`), and a supertest integration test covering register→me→refresh→logout plus 400/409/429 paths.

## Blockers

- none

## Files touched

- `docs/PROJECT_STATE.md` (new)
- `docs/MODULE_INDEX.md` (new)
- `docs/QUEUE.md` (new)
- `docs/TASKS/auth/session-01.md` (new, this file)
- `src/modules/rbac/permissions.ts` (new)
- `src/modules/rbac/require-permission.middleware.ts` (new)
- `src/middleware/authenticate.ts` (new)
- `src/shared/http/types.ts` (new)
- `tests/unit/rbac/permissions.test.ts` (new)
- `tests/unit/rbac/require-permission.middleware.test.ts` (new)
- `tests/unit/authenticate.test.ts` (new)

## Verify results

- `npx vitest run tests/unit/rbac tests/unit/authenticate.test.ts` — 28/28 passed (targeted, touched files only).
- `npm test` (full unit suite) — 83/83 passed, no regressions.
- `npx tsc --noEmit -p tsconfig.json` — clean, 0 errors.
