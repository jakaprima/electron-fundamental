# Changelog

> Append-only history. Never edit a past entry — add a new one that supersedes it.

## [2026-07-14] auth (closes phase-one plan: auth, rbac, task, user)

- Final piece of `docs/PLAN.md`'s 12-step phase-one build: `README.md` documenting setup, env vars, database/migrations (including the `tsc` doesn't copy `.sql` files build caveat), the child-process contract (ready line, `127.0.0.1`-only bind, graceful shutdown on SIGINT/SIGTERM/`disconnect`, `/health`), the full `/api/v1` endpoint surface, and the role→permission matrix — all cross-checked against source rather than written from memory.
- With this, all four modules the plan bundles (`user`, `auth`, `rbac`, `task`) are implemented, tested (154/154, 95.12% coverage), and reviewed. `docs/MODULE_INDEX.md` corrected from stale `planned`/`in-progress` statuses to `done` for all four; `docs/QUEUE.md`'s `rbac`/`task` entries (already done sessions ago but never removed) cleared.
- Ref: `docs/TASKS/auth/session-06.md`, `docs/REVIEWS/auth-session-06.md`.
