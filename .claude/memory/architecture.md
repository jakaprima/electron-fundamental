# Architecture Memory

Canonical architecture doc is `docs/architecture.md` — read that for the real diagrams and layering explanation. This file only holds the meta-mapping the workflow commands need:

- Every `src/modules/<name>/` maps 1:1 to a `docs/TASKS/<name>/` (or legacy `docs/TASKS/<name>.md`) and a `docs/MODULE_INDEX.md` row.
- `src/modules/task/` is the reference implementation others should be compared against when reviewing structure.
- If `docs/architecture.md` and the actual code disagree, trust the code and flag the doc as stale — don't silently follow an outdated diagram.
