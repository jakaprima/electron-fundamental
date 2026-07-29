---
description: Change how an existing module already behaves — impact analysis through an updated, ready-to-execute plan. Usage → /change-request <module-name>
---

Input: `$ARGUMENTS` = module name. Requires a `docs/MODULE_INDEX.md` row already at `done`, `planned`, or `in-progress` — if the module doesn't exist yet, use `/new-feature` instead.

This workflow is the business-facing entry point for "change what already works," as opposed to `/new-feature`'s "build something new." It skips full repository discovery (the module is already known) but treats impact analysis as mandatory, not optional, since altering existing behavior risks breaking callers.

## Phase 1 — Impact Analysis (mandatory)
1. Read the module's existing `docs/ANALYSIS/<module>.md` and `docs/TASKS/<module>/plan.md` if they exist; otherwise read `src/modules/<module>/` directly to establish current behavior.
2. Identify, using targeted reads/greps (delegate anything broader to `Explore`): affected modules, affected files, breaking changes to public contracts (exported types, repository ports, Server Action signatures), migrations, database/API/UI impact, and testing impact.
3. Write/refresh the `## Impact` section in `docs/ANALYSIS/<module>.md` (create the file from `.claude/templates/analysis.md` if the module predates it).

## Phase 2 — Decision
4. State what's changing and why, and record it as the analysis doc's "Decision" (append rather than overwrite if a Decision already exists from the module's original build).

## Phase 3 — Implementation Planning
5. Append a new `## Phase N` section to `docs/TASKS/<module>/plan.md` describing this change (don't rewrite prior phases — they're historical record of what already shipped).
6. Append matching checklist items to `docs/TASKS/<module>/checklist.md`, ordered test-then-implementation per unit of behavior.

## Queue Update
7. Set `docs/MODULE_INDEX.md` status back to `in-progress` if it was `done`. Add the module to `docs/QUEUE.md` if it isn't already there.

## Stop
8. Present the updated plan and stop — implementation happens via `/resume`.
