# Plan: electron-api — Phase One (Auth + RBAC + Task API)

## Context

`electron-fundamental` (Electron 33 + Vite + React) needs a backend with auth, RBAC, and a task module. A prior session decided to build a **standalone API** rather than depend on the `nextjs-basic` Next.js app (which needs MySQL + NextAuth and has no token-issuing endpoint), and scaffolded `/home/j-itmentorapps/Documents/homespace/2_belajar/2_javascript/electron-api`: Express 4 + TypeScript (strict, CJS, tsx) + better-sqlite3 + bcryptjs + jsonwebtoken + zod + vitest/supertest. Only 5 config files exist — every `src/` directory is empty. Its package.json describes it as "Standalone auth/RBAC/task API spawned as a child process by electron-fundamental".

**User confirmed:** Phase one = implement `electron-api` only (no Electron-side integration yet), porting the auth/RBAC/task design from `nextjs-basic`. All work happens in the `electron-api` directory; `nextjs-basic` is read-only reference.

Reference files to port from (`nextjs-basic/`):
- `src/modules/rbac/permissions.ts` — ROLE_PERMISSIONS matrix, `hasPermission`/`hasAnyPermission`
- `src/modules/task/service/task.service.ts` — ownership rules (`assertOwnership`, `canManageAll`)
- `src/modules/task/schemas/task.schema.ts` — zod create/update/query/id schemas
- `src/modules/task/domain/task.types.ts` + `prisma/schema.prisma` — Task model (status PENDING|IN_PROGRESS|COMPLETED|CANCELLED, priority LOW|MEDIUM|HIGH|URGENT)
- `src/lib/auth/mobile-jwt.ts` — access-token claim shape (`sub`, `role`, `email`, `typ`)
- `tasks/application/unified-auth.service.ts` — register/login flow, bcrypt

## Key design decisions

- **Sync repositories** — better-sqlite3 is synchronous; no fake Promises. Async only where bcrypt requires it.
- **Tokens**: access = JWT (HS256, `JWT_ACCESS_SECRET`, TTL from env, claims `sub`/`role`/`email`/`typ:'access'`). Refresh = opaque `crypto.randomBytes(48)` hex, SHA-256-hashed in DB; rotation on refresh; reuse of a revoked token revokes all of that user's tokens.
- **RBAC**: roles `USER | MANAGER | ADMIN` (string column + CHECK). Permissions: `tasks:create/read/update/delete/view_all`, `users:manage` (drop nextjs-basic's commerce perms). USER = own-task CRUD; MANAGER = + `tasks:view_all`; ADMIN = + `users:manage`. Role is never client-settable (register always creates USER).
- **Routes** under `/api/v1`; unversioned `/health` (Electron parent polls it). Envelope everywhere: `{ success, data, meta? }` / `{ success: false, error: { code, message, details? } }`.
- **Migrations**: numbered `.sql` files + tiny runner with `_migrations` table; run automatically at bootstrap (no human on end-user machines) and via `db:migrate` CLI.
- **Layering**: `src/shared/middleware` = module-agnostic (error handler, validate, rate limit, CORS); `src/middleware` = composition-level (`authenticate.ts`, imports auth module). `shared/` never imports from `modules/`.
- **Server binds `127.0.0.1` only**; hand-rolled CORS allowing localhost + `file://`/no-origin (no new deps). Graceful shutdown on SIGINT/SIGTERM/`disconnect` (child-process contract); single ready line on stdout.
- **User module**: repository shared by auth + one admin-only `GET /api/v1/users` (only endpoint exercising `users:manage`; logic thin enough to skip a service class).

## Database schema (`001_init.sql`)

- `users(id, email UNIQUE COLLATE NOCASE, name, password_hash, role CHECK, created_at, updated_at)` — ISO-8601 TEXT dates throughout
- `refresh_tokens(id, user_id FK CASCADE, token_hash UNIQUE, expires_at, revoked_at, created_at)` + index on user_id
- `tasks(id, title, description, status CHECK, priority CHECK, due_date, user_id FK CASCADE, created_at, updated_at)` + indexes on user_id/status/priority
- Pragmas: WAL, foreign_keys ON, busy_timeout 5000

## Endpoints

| Method | Path | Auth | Permission / notes |
|---|---|---|---|
| GET | `/health` | none | liveness for Electron parent |
| POST | `/api/v1/auth/register` | none | rate-limited → 201 `{ user, tokens }` |
| POST | `/api/v1/auth/login` | none | rate-limited → `{ user, tokens }` |
| POST | `/api/v1/auth/refresh` | body token | rate-limited → rotated `{ tokens }` |
| POST | `/api/v1/auth/logout` | Bearer | idempotent revoke |
| GET | `/api/v1/auth/me` | Bearer | PublicUser |
| GET | `/api/v1/tasks` | Bearer | `tasks:read`; filters status/priority/search/page/limit; `?userId=` honored only with `tasks:view_all`, else always own tasks |
| POST | `/api/v1/tasks` | Bearer | `tasks:create`; `userId` from token, never body |
| GET/PATCH/DELETE | `/api/v1/tasks/:id` | Bearer | `tasks:read/update/delete` + ownership or `tasks:view_all`; 403 cross-user, 404 absent |
| GET | `/api/v1/users` | Bearer | `users:manage`; paginated PublicUser list |

Errors: 400 VALIDATION_ERROR (zod issues in details), 401, 403, 404, 409 (duplicate email), 429.

## Files to create

```
vitest.config.ts                                    # v8 coverage, 80% thresholds, tests/setup.ts
src/config/env.ts                                   # dotenv + zod, fail-fast, frozen config
src/infrastructure/database/{connection,migrate,migrate-cli}.ts
src/infrastructure/database/migrations/001_init.sql
src/shared/errors/{app-error,index}.ts              # AppError + Validation/Unauthorized/Forbidden/NotFound/Conflict/TooManyRequests
src/shared/http/{response,types}.ts                 # envelope helpers; Express Request.user declaration merge
src/shared/middleware/{error-handler,validate,rate-limit,cors}.ts
src/modules/user/domain/{user.types,user.repository.port}.ts
src/modules/user/infrastructure/sqlite-user.repository.ts
src/modules/user/routes/user.routes.ts
src/modules/auth/domain/{auth.types,refresh-token.repository.port}.ts
src/modules/auth/infrastructure/{sqlite-refresh-token.repository,token.service}.ts
src/modules/auth/application/auth.service.ts
src/modules/auth/schemas/auth.schema.ts
src/modules/auth/routes/auth.routes.ts
src/middleware/authenticate.ts
src/modules/rbac/{permissions,require-permission.middleware}.ts
src/modules/task/domain/{task.types,task.repository.port,task.errors}.ts
src/modules/task/infrastructure/sqlite-task.repository.ts
src/modules/task/application/task.service.ts
src/modules/task/schemas/task.schema.ts
src/modules/task/routes/task.routes.ts
src/app.ts                                          # createApp(deps) factory — no listen(); supertest target
src/index.ts                                        # bootstrap, migrations, 127.0.0.1 listen, graceful shutdown
tests/setup.ts, tests/helpers/test-app.ts           # :memory: DB app factory; registerAndLogin helper (direct repo insert for MANAGER/ADMIN)
tests/unit/... , tests/integration/...              # per step order below
README.md
```

## Implementation order (TDD — each step red→green→commit)

0. `git init` + commit scaffold; `npm install`; vitest harness + smoke test
1. Config loader (`env.ts`) — validation failures throw with readable issues
2. DB connection + migration runner + `001_init.sql` (idempotent re-run test)
3. Shared errors + envelope + error handler (AppError mapping; unknown errors → 500 without leak)
4. Validate middleware + in-memory rate limiter (fixed window, `Retry-After`, `.reset()` for tests)
5. User domain + sqlite repository (unique email, case-insensitive lookup, pagination)
6. Token service + auth service (units on real in-memory sqlite: register/login/refresh rotation/reuse-detection/logout/me; uniform "Invalid credentials")
7. RBAC permissions (table-driven full matrix) + `requirePermission` + `authenticate` middleware
8. Auth integration (supertest: register→me→refresh→logout flow, 400/409/429, envelope asserted) — build `app.ts` partially + test helpers
9. Task repository + service units (CRUD, filters, search, ownership: owner/stranger/canManageAll)
10. Task + user integration (USER sees only own even with `?userId=`; MANAGER/ADMIN see all; 401/403 paths) — finish `app.ts`
11. `src/index.ts` bootstrap + CORS + hardening; coverage check ≥80%
12. `README.md` (endpoints, env, child-process contract: ready line, SIGTERM, `/health`)

## Verification

- `npm test` and `npm run test:coverage` green with ≥80% coverage.
- `npm run db:migrate` then `npm run dev`; manual end-to-end with curl:
  `POST /api/v1/auth/register` → use accessToken → `POST /api/v1/tasks` → `GET /api/v1/tasks` → `PATCH`/`DELETE` → `POST /api/v1/auth/refresh` (old refresh token must then fail) → promote a user to ADMIN via sqlite and verify `GET /api/v1/users` 200 vs 403 for USER.
- Confirm server only listens on 127.0.0.1 (`ss -tlnp | grep 4317`) and shuts down cleanly on Ctrl+C (WAL files checkpointed).

## Risks / notes

- `tsc` won't copy `.sql` to `dist` — README documents a copy step (or later switch to `.ts` migrations exporting SQL strings).
- better-sqlite3 ABI: child must be spawned with system Node/tsx, not `ELECTRON_RUN_AS_NODE`, else electron-rebuild is needed (README note).
- Phase two (not this plan): Electron-side HTTP client, IPC channels, token storage via `safeStorage`, login + task UI in `electron-fundamental`.
