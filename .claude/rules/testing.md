# Testing Rules

- Unit/component tests live in `src/tests/`. Layered auth integration tests live in `tasks/` mirroring domain/application/infrastructure/api. E2E specs live in `e2e/`.
- A new `*.repository.port.ts` implementation gets an infrastructure-layer test, not just a component test — match the layer you added code to.
- Use AAA structure (Arrange-Act-Assert) and descriptive `test('does X when Y')` names — see the global testing rule for examples.
- The Verify phase (`/resume`, or `/hotfix`'s own lighter pass) runs targeted tests for touched files, not the full suite — reserve `npm run test:coverage` for the Complete phase's (`/resume` or `/release`) final check on a module.
