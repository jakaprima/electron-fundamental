# Naming Rules

- Components and types: `PascalCase`. Functions, variables, hooks: `camelCase`, hooks prefixed `use`.
- Repository ports: `<entity>.repository.port.ts`. Prisma implementations: `prisma-<entity>.repository.ts`.
- Route groups under `src/app/`: `(auth)` for login/register/password flows, `(app)` for authenticated pages, `(dashboard)` for the dashboard — don't add a page to the wrong group.
- Session logs: `docs/TASKS/<module>/session-NN.md`, zero-padded two digits, strictly increasing, never reused.
- Review docs: `docs/REVIEWS/<module>-session-NN.md`, matching the session number they reviewed.
