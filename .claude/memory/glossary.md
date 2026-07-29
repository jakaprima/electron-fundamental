# Glossary

- **Module** — a domain folder under `src/modules/` (currently: `auth`, `rbac`, `task`, `user`), with a matching `docs/TASKS/<module>/` doc set.
- **Port** — a repository interface (`*.repository.port.ts`) that domain/application code depends on instead of Prisma directly.
- **Adapter** — the concrete implementation of a port (`prisma-*.repository.ts`) living in `infrastructure/`.
- **RBAC guard** — a permission check that goes through `src/modules/rbac/guards.ts`, never hand-rolled in a route/component.
- **Audit log** — the record of security-sensitive actions written via `src/lib/auth/audit-log.ts`.
- **Checklist item** — one small, independently-completable unit of work in `docs/TASKS/<module>/checklist.md`; the atomic unit the Continue Current Session phase (`/resume`) operates on.
- **Session** — one Continue Current Session, Verify, or Review phase pass (via `/resume`), logged as `docs/TASKS/<module>/session-NN.md`.
