# WTF Monorepo

Applications:
- service-game-integration - NestJS backend service
- web-game-integration - Next.js frontend application
- E2E test projects for both apps

Quality Assurance:
- Husky - Git hooks that run before commits
- Lint-staged - Runs Prettier on staged files during pre-commit
- Commit Message Validation - Enforces conventional commit format (feat/fix/chore)
- ESLint - Code linting for consistency
- Prettier - Code formatting

GitHub Actions CI/CD:
- tests.yml - Runs lint, tests, and build on PR/push to main
- sonarqube.yml - Code quality analysis with SonarQube

Database:
- Prisma - ORM with migrations and schema management

Testing:
- Jest - Unit testing framework
- Playwright - E2E testing for web apps

