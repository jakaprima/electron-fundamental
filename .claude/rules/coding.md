# Coding Rules

Supplements the global coding-style rules — only what's specific to this repo.

- TypeScript strict mode is on — don't add `any` or `as unknown as X` to silence an error; fix the type.
- Use `@/*` path aliases (`@/modules/*`, `@/lib/*`, `@/shared/*`, `@/components/*`, `@/config`) — never `../../..` relative imports across module boundaries.
- Business logic belongs in `service`/`application`, never in a route handler, Server Action, or component — those layers only orchestrate.
- New env vars are added to `src/config/env.ts` (zod-validated), never read as a raw `process.env.X` elsewhere.
- Match the existing module's style when extending it (e.g. `task` module's patterns) over introducing a new pattern for the same problem.
