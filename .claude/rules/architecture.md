# Architecture Rules

Full picture lives in `docs/architecture.md` and the root `CLAUDE.md`. This file is the short checklist the Continue Current Session and Review phases (run via `/resume`) apply on every change — don't re-read the full architecture doc every time, just these bullets:

- One module = one folder under `src/modules/<name>/`. Never split a module's domain logic across folders.
- Dependency direction is one-way: `domain → application/service → infrastructure`. Infrastructure and routes/components depend on domain/application, never the reverse.
- Always code against the port (`*.repository.port.ts`), never call `prisma` directly outside a module's `infrastructure/` layer.
- `src/modules/task/` is the reference layout — when unsure how a new module should be shaped, copy its structure, not an older module's.
- Anything importing Prisma runs on the Node.js runtime, not Edge.
- New route handlers go under `src/app/api/...` (App Router registers routes there only) — a route file anywhere else (e.g. under `tasks/api/`) is dead code that silently 404s. This exact mistake is what `docs/TASKS/next-plan.md` Session 1 is fixing.
