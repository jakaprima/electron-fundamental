---
description: Change the data model or a cross-cutting architectural dependency — mandatory impact analysis, schema sync, and the full verify/review/close-out lifecycle. Usage → /migration <module-name>
---

Input: `$ARGUMENTS` = module name (the module that owns the schema/dependency change). Use this instead of `/change-request` when the change touches `prisma/schema.prisma`, a shared cross-module dependency, or another architectural boundary — the extra structure exists because these changes are the hardest to safely reverse once shipped.

## Impact Analysis (mandatory, DB/API-focused)
1. Read the module's `docs/ANALYSIS/<module>.md` and current `prisma/schema.prisma`. Identify: exactly which tables/columns/indexes change, whether `npm run db:push` is safe as-is or existing data needs a backfill first, cascading-delete implications, and query-performance impact.
2. Identify every other module or route that reads/writes the affected tables (delegate a broad search to `Explore` rather than reading ad hoc). List them as "Affected modules" / "Affected files" in the analysis doc's `## Impact` section — treat any exported type or repository port change as a breaking change to call out explicitly.
3. Write/refresh the `## Impact` section in `docs/ANALYSIS/<module>.md`, covering database, API, UI, and testing impact. Use "None identified" only where truly not applicable.

## Schema Change Planning
4. Update `prisma/schema.prisma` for the new shape. Append a new `## Phase N` section to `docs/TASKS/<module>/plan.md` describing the migration, and matching checklist items (test-then-implementation per unit of behavior) to `docs/TASKS/<module>/checklist.md`.

## Implementation
5. Hand off to `/resume`'s Continue Current Session phase for the actual TDD implementation against the new schema.

## Schema Sync
6. After any schema edit, run `npm run db:generate` to regenerate Prisma client types, then `npm run db:push` to apply it — never `npm run db:migrate`, this project's deployment target doesn't support it (its hosting provider's replica setup is why `db:push` is used instead of migration files).

## Verify / Review / Complete
7. Continue through `/resume`'s Verify and Review phases, paying particular attention to the security checklist's authorization/input-validation items given schema changes often touch access patterns. Close out via `/resume`'s Complete phase (or `/release` if verify/review already passed in a prior session).
