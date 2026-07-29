---
description: Stand up a new module or feature from scratch — discovery through a ready-to-execute plan. Usage → /new-feature <module-name>
---

Input: `$ARGUMENTS` = module or feature name. If empty, ask for one — don't guess.

This workflow is the business-facing entry point for "build something that doesn't exist yet." Internally it runs four phases in order, then stops — it never implements code itself (that's `/resume`).

## Phase 1 — Repository Discovery
1. Check `docs/MODULE_INDEX.md` — if the module already has a row, stop and tell the user its current status instead of re-discovering (use `/change-request` for existing modules).
2. Survey only what's relevant: search `src/modules/` for anything with a similar name, check `docs/architecture.md` for where this module should live, and look at one existing module (prefer `src/modules/task/` — the reference implementation) to confirm the layering pattern to follow. Delegate anything broader to the `Explore` agent — keep this workflow's own context small.
3. Write `docs/ANALYSIS/<module>.md` using `.claude/templates/analysis.md`: problem statement, existing touchpoints, constraints, open questions. Do not fill in "Decision" yet.
4. Add a line to `docs/ANALYSIS/INDEX.md`. Add a row to `docs/MODULE_INDEX.md` with status `discovered`.

## Phase 2 — Impact Analysis
5. Using only files already referenced in the analysis doc plus targeted greps/reads for what they import or are imported by (delegate anything broader to `Explore`), identify: affected modules, affected files, breaking changes, migrations (`prisma/schema.prisma` + `db:push` safety), database/API/UI impact, and testing impact (which of `src/tests/`, `tasks/`, `e2e/` need coverage).
6. Write an `## Impact` section into `docs/ANALYSIS/<module>.md`. Use "None identified" where a category doesn't apply — don't omit the heading.

## Phase 3 — Architecture Analysis & Decision
7. For each open question in the analysis doc, read only the specific files it names — not a fresh broad search. Fill in "Decision": the chosen approach and why, plus rejected alternatives in one line each.
8. Leave genuinely open questions open — ask the user directly on anything irreversible (schema shape, auth behavior, RBAC permissions) rather than guessing.

## Phase 4 — Implementation Planning
9. Write `docs/TASKS/<module>/plan.md` using `.claude/templates/implementation-plan.md`: goal, scope (explicit in/out), approach, phases, risks, dependencies, and a **Test Strategy** line (which of `src/tests/`, `tasks/`, `e2e/` this change needs, per `.claude/rules/testing.md`).
10. Write `docs/TASKS/<module>/checklist.md`: a flat, ordered list of small checkboxes grouped into `## Phase N` headers matching `plan.md`, each item completable in one `/resume` pass. For each unit of behavior, order the pair as **test item, then implementation item** — execution runs TDD (RED → GREEN) per item.

## Queue Update
11. Update `docs/MODULE_INDEX.md` status to `planned`. Add the module to `docs/QUEUE.md` if it isn't already there.

## Stop
12. Present the plan and stop. Do not start implementing — that's `/resume`, or explicit user go-ahead.
