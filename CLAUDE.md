# CLAUDE.md

## Workflow Rules

- When asked to fix or implement something, ALWAYS propose a plan first and get approval before editing any code. Do NOT jump straight into coding.
- Prefer minimal, focused changes. Do NOT over-engineer or add logic/fields/features the user didn't explicitly ask for. When in doubt, do less and ask.

## Project Architecture

This is an Nx monorepo with NestJS backend (CQRS pattern) and React/PixiJS frontend using TypeScript. Key packages: game-template, game-client, common. Always check which library/package a file belongs to before editing.

## Debugging

When fixing bugs, verify the ACTUAL root cause before proposing fixes. Run the failing test/command first to see the real error. Do not guess based on code reading alone.

## Verification

After implementing changes, always run `nx build` and relevant tests to verify. Do NOT declare success without confirming the build passes.

## Code Conventions

When user asks about existing code patterns (DI tokens, context providers, shared utilities), search the codebase for existing implementations before creating new ones. Import from existing packages rather than duplicating.