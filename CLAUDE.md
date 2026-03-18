# CLAUDE.md

## Workflow Rules

- When asked to fix or implement something, ALWAYS propose a plan first and get approval before editing any code. Do NOT jump straight into coding.
- Prefer minimal, focused changes. Do NOT over-engineer or add logic/fields/features the user didn't explicitly ask for. When in doubt, do less and ask.
- When fixing bugs, always run the relevant tests (`npm test` or `npm run test:e2e`) after applying changes rather than just analyzing code. Do not stop at diagnosis — apply the fix and verify it passes.

## Project Architecture

Nx monorepo with NestJS backend (CQRS pattern) and React/PixiJS frontend, all TypeScript.
Stack: Prisma ORM, Redis, Kafka. E2E tests use Jest (NOT Playwright).

- `apps/` — services (`service-game-aggregator`, `service-game-gateway`, `service-league-management`) + web apps (`web-game-template`, `web-game-integration`) + e2e test projects
- `libs/` — shared libraries (`common`, `game-client`, `game-ui`, `rng`, `db-client-*`, `prisma`)
- `games/` — game implementations (`web-game-royal-flush`)

Always check which app/lib a file belongs to before editing. Use existing test helpers and axios utilities rather than creating new ones.

## Commands

```bash
npx nx build <project>          # Build a specific project
npx nx test <project>           # Unit tests for a project
npx nx test <project>-e2e      # E2E tests
npx nx run-many -t build        # Build all
npx nx run-many -t test         # Test all
npx nx run-many -t lint         # Lint all
npm run prisma:generate         # Generate all 3 Prisma clients
npm run prisma:migrate:dev      # Run migrations for all schemas
```

## Architecture

Prefer architectural solutions (guards, interceptors) over embedding cross-cutting logic in individual commands/handlers. Ask before choosing the implementation level for cross-cutting concerns.

## Debugging

When fixing bugs, verify the ACTUAL root cause before proposing fixes. Run the failing test/command first to see the real error. Do not guess based on code reading alone.

## Verification

After implementing changes, always run `nx build` and relevant tests to verify. Do NOT declare success without confirming the build passes.

## Code Conventions

When user asks about existing code patterns (DI tokens, context providers, shared utilities), search the codebase for existing implementations before creating new ones. Import from existing packages rather than duplicating.

## Testing

When creating test utilities or shared logic, always check for existing shared helpers in common/test packages first. Create reusable shared helpers rather than duplicating code across test files.

## Prisma

Three separate Prisma schemas under `libs/prisma/`: `client-aggregator`, `client-game-gateway`, `client-league-management`.
After schema changes, run `npm run prisma:generate` (generates all three clients).
Stale dist/generated Prisma types are a common source of false compilation errors.

## Docker / CI

For Docker/CI changes, always verify npm workspace resolution still works after modifying COPY order. Copy only package.json files before `npm ci`, then copy full source after.