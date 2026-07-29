# Security Rules (repo-specific)

Full checklist is in the global security rule. This repo's specific enforcement points — the Review phase (run via `/resume`, `/hotfix`, or `/migration`) must check these whenever a module touches auth, RBAC, or user input:

- Security-sensitive actions (login, registration, password reset, verification) go through `src/lib/auth/audit-log.ts` — a new auth-adjacent action without an audit-log call is a finding, not a style nit.
- Authorization checks go through `src/modules/rbac/guards.ts` / `permissions.ts` — a hand-rolled `if (user.role === ...)` check anywhere else is a finding.
- Sensitive endpoints must be wrapped with `src/lib/rate-limit.ts` — an auth route without it is a finding (see `docs/TASKS/next-plan.md` for the existing pattern to copy from `register/route.ts`).
- All external input (forms, API bodies) must go through a zod schema — no schema, no merge.
- Never commit real secrets to `.env.example` or any tracked file.
