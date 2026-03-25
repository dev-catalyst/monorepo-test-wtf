# Dynamic API Keys Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static `ADMIN_API_KEY` env var with per-user/bot DB-stored API keys (SHA-256 hashed) for admin endpoint authentication.

**Architecture:** New `ApiKey` Prisma model + repository + CQRS query. Rewrite `AdminGuard` to hash incoming `x-api-key` header, look up via query, attach identity to request. Update audit integration and all E2E tests.

**Tech Stack:** NestJS, Prisma ORM, PostgreSQL, Jest (E2E), crypto (Node.js built-in)

**Spec:** `docs/superpowers/specs/2026-03-25-dynamic-api-keys-design.md`

---

## File Map

### New Files
- `apps/service-game-aggregator/src/api-key/application/boundaries/api-key-repository.interface.ts` — repository interface
- `apps/service-game-aggregator/src/api-key/infrastructure/persistence/api-key.repository.ts` — Prisma repository implementation
- `apps/service-game-aggregator/src/api-key/application/queries/validate-api-key.query.ts` — CQRS query (hash + lookup)
- `apps/service-game-aggregator/src/api-key/application/queries/dto/validate-api-key.dto.ts` — query DTOs
- `apps/service-game-aggregator/src/api-key/domain/entities/api-key.entity.ts` — domain entity
- `apps/service-game-aggregator/src/api-key/infrastructure/persistence/api-key.mapper.ts` — Prisma ↔ domain mapper
- `apps/service-game-aggregator/src/api-key/api-key.module.ts` — NestJS module
- `apps/service-game-aggregator-e2e/src/support/helpers/api-key-seed.ts` — E2E test helper for seeding API keys
- `scripts/generate-api-keys.ts` — one-off key generation script

### Modified Files
- `libs/prisma/client-aggregator/schema.prisma` — add `ApiKey` model
- `apps/service-game-aggregator/src/common/di-tokens.ts` — add `DbContextToken.API_KEY_REPOSITORY` and `QueryToken.VALIDATE_API_KEY`
- `apps/service-game-aggregator/src/common/infrastructure/db-client/db-client.module.ts` — register `ApiKeyRepository`
- `apps/service-game-aggregator/src/common/infrastructure/guards/admin.guard.ts` — rewrite to use query
- `apps/service-game-aggregator/src/app.module.ts` — import `ApiKeyModule`
- `apps/service-game-aggregator/src/game/game.module.ts` — import `ApiKeyModule` (has `AdminGuard` in providers)
- `libs/common/src/infrastructure/config/cors.config.ts` — `X-Admin-Api-Key` → `X-Api-Key`
- `apps/service-game-aggregator/src/audit/infrastructure/interceptors/audit.interceptor.ts` — read `request['apiKey']` for actor identity
- `.env.example` — remove `ADMIN_API_KEY`
- `.env.test` — remove `ADMIN_API_KEY`
- `.env` — remove `ADMIN_API_KEY` (gitignored, manual step)
- All 11 E2E test files + 1 helper (listed in spec)

---

### Task 1: Prisma Schema & Migration

**Files:**
- Modify: `libs/prisma/client-aggregator/schema.prisma`

- [ ] **Step 1: Add `ApiKey` model to schema**

Append after the `AuditLog` model in `libs/prisma/client-aggregator/schema.prisma`:

```prisma
model ApiKey {
  id           String    @id @default(uuid(7))
  name         String    @db.VarChar(100)
  key_hash     String    @unique @db.VarChar(64)
  is_active    Boolean   @default(true)
  last_used_at DateTime? @db.Timestamptz(6)
  created_at   DateTime  @default(now()) @db.Timestamptz(6)

  @@map("api_keys")
}
```

- [ ] **Step 2: Generate Prisma client**

Run: `npm run prisma:generate`
Expected: All 3 Prisma clients regenerated successfully.

- [ ] **Step 3: Create migration**

Run: `npx prisma migrate dev --name add_api_keys_table --schema libs/prisma/client-aggregator/schema.prisma`
Expected: Migration created, `api_keys` table with columns `id`, `name`, `key_hash` (unique index), `is_active`, `last_used_at`, `created_at`.

- [ ] **Step 4: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 5: Commit**

```bash
git add libs/prisma/client-aggregator/ libs/db-client-aggregator/
git commit -m "feat: add ApiKey model and migration for dynamic admin API keys"
```

---

### Task 2: DI Tokens

**Files:**
- Modify: `apps/service-game-aggregator/src/common/di-tokens.ts`

- [ ] **Step 1: Add new tokens**

In `DbContextToken` enum, add:
```typescript
API_KEY_REPOSITORY = 'API_KEY_REPOSITORY',
```

In `QueryToken` enum, add:
```typescript
VALIDATE_API_KEY = 'VALIDATE_API_KEY',
```

- [ ] **Step 2: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator/src/common/di-tokens.ts
git commit -m "feat: add API_KEY_REPOSITORY and VALIDATE_API_KEY DI tokens"
```

---

### Task 3: Domain Entity & Mapper

**Files:**
- Create: `apps/service-game-aggregator/src/api-key/domain/entities/api-key.entity.ts`
- Create: `apps/service-game-aggregator/src/api-key/infrastructure/persistence/api-key.mapper.ts`

- [ ] **Step 1: Create domain entity**

```typescript
// apps/service-game-aggregator/src/api-key/domain/entities/api-key.entity.ts
export class ApiKey {
  id: string;
  name: string;
  keyHash: string;
  isActive: boolean;
  lastUsedAt: Date | null;
  createdAt: Date;
}
```

- [ ] **Step 2: Create mapper**

```typescript
// apps/service-game-aggregator/src/api-key/infrastructure/persistence/api-key.mapper.ts
import type { ApiKey as PrismaApiKey } from '@wtfstudios/db-client-aggregator';

import { ApiKey } from '../../domain/entities/api-key.entity';

export class ApiKeyMapper {
  static toDto(raw: PrismaApiKey): ApiKey {
    const entity = new ApiKey();
    entity.id = raw.id;
    entity.name = raw.name;
    entity.keyHash = raw.key_hash;
    entity.isActive = raw.is_active;
    entity.lastUsedAt = raw.last_used_at;
    entity.createdAt = raw.created_at;
    return entity;
  }
}
```

- [ ] **Step 3: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 4: Commit**

```bash
git add apps/service-game-aggregator/src/api-key/
git commit -m "feat: add ApiKey domain entity and Prisma mapper"
```

---

### Task 4: Repository Interface & Implementation

**Files:**
- Create: `apps/service-game-aggregator/src/api-key/application/boundaries/api-key-repository.interface.ts`
- Create: `apps/service-game-aggregator/src/api-key/infrastructure/persistence/api-key.repository.ts`
- Modify: `apps/service-game-aggregator/src/common/infrastructure/db-client/db-client.module.ts`

- [ ] **Step 1: Create repository interface**

```typescript
// apps/service-game-aggregator/src/api-key/application/boundaries/api-key-repository.interface.ts
import { ApiKey } from '../../domain/entities/api-key.entity';

export interface IApiKeyRepository {
  findByKeyHash(keyHash: string): Promise<ApiKey | null>;
  updateLastUsed(id: string): Promise<void>;
}
```

- [ ] **Step 2: Create repository implementation**

Follow the `ShutdownRepository` / `AuditLogRepository` pattern — extend `PrismaRepository`, inject `DatabaseClient` and `TransactionContext`:

```typescript
// apps/service-game-aggregator/src/api-key/infrastructure/persistence/api-key.repository.ts
import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IApiKeyRepository } from '../../application/boundaries/api-key-repository.interface';
import { ApiKey } from '../../domain/entities/api-key.entity';
import { ApiKeyMapper } from './api-key.mapper';

@Injectable({ scope: Scope.REQUEST })
export class ApiKeyRepository
  extends PrismaRepository<'apiKey'>
  implements IApiKeyRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'apiKey');
  }

  async findByKeyHash(keyHash: string): Promise<ApiKey | null> {
    const result = await this.repositoryTx.findFirst({
      where: { key_hash: keyHash, is_active: true },
    });

    if (!result) {
      return null;
    }

    return ApiKeyMapper.toDto(result);
  }

  async updateLastUsed(id: string): Promise<void> {
    await this.repositoryTx.update({
      where: { id },
      data: { last_used_at: new Date() },
    });
  }
}
```

> **Note:** The Prisma model name in the generated client for `PrismaRepository<'apiKey'>` — verify the exact key by checking the generated Prisma client types after Task 1. It should be `'apiKey'` (camelCase of the model name).

- [ ] **Step 3: Register repository in `DatabaseClientModule`**

In `apps/service-game-aggregator/src/common/infrastructure/db-client/db-client.module.ts`, add the import and provider:

```typescript
import { ApiKeyRepository } from '../../../api-key/infrastructure/persistence/api-key.repository';
```

Add to `providers` array:
```typescript
{
  provide: DbContextToken.API_KEY_REPOSITORY,
  useClass: ApiKeyRepository,
},
```

Also add to the `exports` array (the guard needs this token from outside the module):
```typescript
{
  provide: DbContextToken.API_KEY_REPOSITORY,
  useClass: ApiKeyRepository,
},
```

- [ ] **Step 4: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 5: Commit**

```bash
git add apps/service-game-aggregator/src/api-key/application/boundaries/ apps/service-game-aggregator/src/api-key/infrastructure/persistence/ apps/service-game-aggregator/src/common/infrastructure/db-client/db-client.module.ts
git commit -m "feat: add ApiKeyRepository with DB registration"
```

---

### Task 5: ValidateApiKey Query

**Files:**
- Create: `apps/service-game-aggregator/src/api-key/application/queries/dto/validate-api-key.dto.ts`
- Create: `apps/service-game-aggregator/src/api-key/application/queries/validate-api-key.query.ts`

- [ ] **Step 1: Create DTOs**

```typescript
// apps/service-game-aggregator/src/api-key/application/queries/dto/validate-api-key.dto.ts
import { ApiKey } from '../../../domain/entities/api-key.entity';

export class ValidateApiKeyQueryInput {
  key: string;
}

export class ValidateApiKeyQueryOutput extends ApiKey {}
```

- [ ] **Step 2: Create query implementation**

This query does NOT use `this._dbContext` (ApiKey is not in IDbContext). Instead, inject the repository directly via `@Inject(DbContextToken.API_KEY_REPOSITORY)`:

```typescript
// apps/service-game-aggregator/src/api-key/application/queries/validate-api-key.query.ts
import { Inject, Injectable, Scope } from '@nestjs/common';

import { createHash } from 'crypto';

import { DbContextToken } from '../../../common/di-tokens';
import type { IApiKeyRepository } from '../boundaries/api-key-repository.interface';
import {
  ValidateApiKeyQueryInput,
  ValidateApiKeyQueryOutput,
} from './dto/validate-api-key.dto';

export interface IValidateApiKeyQuery {
  execute(
    args: ValidateApiKeyQueryInput,
  ): Promise<ValidateApiKeyQueryOutput | null>;
}

@Injectable({ scope: Scope.REQUEST })
export class ValidateApiKeyQuery implements IValidateApiKeyQuery {
  constructor(
    @Inject(DbContextToken.API_KEY_REPOSITORY)
    private readonly _apiKeyRepository: IApiKeyRepository,
  ) {}

  async execute(
    input: ValidateApiKeyQueryInput,
  ): Promise<ValidateApiKeyQueryOutput | null> {
    const keyHash = createHash('sha256').update(input.key).digest('hex');
    return this._apiKeyRepository.findByKeyHash(keyHash);
  }
}
```

> **Note:** This query does NOT extend the base `Query` class because it doesn't need `IDbContext`. It follows a simpler pattern with direct repository injection, since `ApiKey` is a standalone concern not part of the main `DbContext`.

- [ ] **Step 3: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 4: Commit**

```bash
git add apps/service-game-aggregator/src/api-key/application/queries/
git commit -m "feat: add ValidateApiKeyQuery with SHA-256 hashing"
```

---

### Task 6: ApiKey Module

**Files:**
- Create: `apps/service-game-aggregator/src/api-key/api-key.module.ts`
- Modify: `apps/service-game-aggregator/src/app.module.ts`
- Modify: `apps/service-game-aggregator/src/game/game.module.ts`

- [ ] **Step 1: Create ApiKey module**

```typescript
// apps/service-game-aggregator/src/api-key/api-key.module.ts
import { Module } from '@nestjs/common';

import { QueryToken } from '../common/di-tokens';
import { ValidateApiKeyQuery } from './application/queries/validate-api-key.query';

@Module({
  providers: [
    {
      provide: QueryToken.VALIDATE_API_KEY,
      useClass: ValidateApiKeyQuery,
    },
  ],
  exports: [QueryToken.VALIDATE_API_KEY],
})
export class ApiKeyModule {}
```

- [ ] **Step 2: Import `ApiKeyModule` in `AppModule`**

In `apps/service-game-aggregator/src/app.module.ts`:
- Add import: `import { ApiKeyModule } from './api-key/api-key.module';`
- Add `ApiKeyModule` to the `imports` array

- [ ] **Step 3: Import `ApiKeyModule` in `GameModule`**

In `apps/service-game-aggregator/src/game/game.module.ts`:
- Add import: `import { ApiKeyModule } from '../api-key/api-key.module';`
- Add `ApiKeyModule` to the `imports` array

- [ ] **Step 4: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 5: Commit**

```bash
git add apps/service-game-aggregator/src/api-key/api-key.module.ts apps/service-game-aggregator/src/app.module.ts apps/service-game-aggregator/src/game/game.module.ts
git commit -m "feat: create ApiKeyModule and register in AppModule and GameModule"
```

---

### Task 7: Rewrite AdminGuard

**Files:**
- Modify: `apps/service-game-aggregator/src/common/infrastructure/guards/admin.guard.ts`

- [ ] **Step 1: Rewrite the guard**

Replace the entire file content. **Important:** The guard must be `@Injectable({ scope: Scope.REQUEST })` because it injects request-scoped dependencies (same pattern as `MerchantGuard`).

```typescript
// apps/service-game-aggregator/src/common/infrastructure/guards/admin.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  Scope,
  UnauthorizedException,
} from '@nestjs/common';

import * as Sentry from '@sentry/node';

import { DbContextToken, QueryToken } from '../../di-tokens';
import type { IValidateApiKeyQuery } from '../../../api-key/application/queries/validate-api-key.query';
import type { IApiKeyRepository } from '../../../api-key/application/boundaries/api-key-repository.interface';

const API_KEY_REGEX = /^[0-9a-f]{64}$/;

@Injectable({ scope: Scope.REQUEST })
export class AdminGuard implements CanActivate {
  private readonly _logger = new Logger(AdminGuard.name);

  constructor(
    @Inject(QueryToken.VALIDATE_API_KEY)
    private readonly _validateApiKey: IValidateApiKeyQuery,
    @Inject(DbContextToken.API_KEY_REPOSITORY)
    private readonly _apiKeyRepository: IApiKeyRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'] as string | undefined;

    if (!apiKey || !API_KEY_REGEX.test(apiKey)) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validatedKey = await this._validateApiKey.execute({ key: apiKey });

    if (!validatedKey) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Attach API key identity to request for audit logging
    request['apiKey'] = validatedKey;

    // Fire-and-forget: update last_used_at
    this._apiKeyRepository.updateLastUsed(validatedKey.id).catch((err) => {
      this._logger.error('Failed to update API key last_used_at', err);
      Sentry.captureException(err);
    });

    return true;
  }
}
```

- [ ] **Step 2: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator/src/common/infrastructure/guards/admin.guard.ts
git commit -m "feat: rewrite AdminGuard to use DB-stored API keys with SHA-256 lookup"
```

---

### Task 8: CORS & Env Cleanup

**Files:**
- Modify: `libs/common/src/infrastructure/config/cors.config.ts`
- Modify: `.env.example`
- Modify: `.env.test`

- [ ] **Step 1: Update CORS allowed headers**

In `libs/common/src/infrastructure/config/cors.config.ts`, replace:
```typescript
'X-Admin-Api-Key', // Used by AdminGuard
```
with:
```typescript
'X-Api-Key', // Used by AdminGuard
```

- [ ] **Step 2: Remove `ADMIN_API_KEY` from `.env.example`**

Remove the line:
```
ADMIN_API_KEY=admin-api-key
```

- [ ] **Step 3: Remove `ADMIN_API_KEY` from `.env.test`**

Remove the line:
```
ADMIN_API_KEY=admin-api-key
```

- [ ] **Step 4: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 5: Commit**

```bash
git add libs/common/src/infrastructure/config/cors.config.ts .env.example .env.test
git commit -m "feat: update CORS header to x-api-key and remove ADMIN_API_KEY from env files"
```

---

### Task 9: Audit Interceptor Update

**Files:**
- Modify: `apps/service-game-aggregator/src/audit/infrastructure/interceptors/audit.interceptor.ts`

- [ ] **Step 1: Update actor resolution to check `request['apiKey']`**

In the `logAudit` method (around line 99-107), update the actor resolution logic. Currently:

```typescript
const merchant = (request as unknown as Record<string, unknown>)[
  'merchant'
] as { id?: string } | undefined;
// ...
const actorType = config.actorType ?? this.resolveActorType(merchant);
const actorId = config.extractActorId
  ? config.extractActorId(request)
  : (merchant?.id ?? 'system');
```

Update to also check for `apiKey`:

```typescript
const merchant = (request as unknown as Record<string, unknown>)[
  'merchant'
] as { id?: string } | undefined;
const apiKeyIdentity = (request as unknown as Record<string, unknown>)[
  'apiKey'
] as { id?: string; name?: string } | undefined;
// ...
const actorType = config.actorType ?? this.resolveActorType(merchant, apiKeyIdentity);
const actorId = config.extractActorId
  ? config.extractActorId(request)
  : (apiKeyIdentity?.id ?? merchant?.id ?? 'system');
```

Update `resolveActorType`:

```typescript
private resolveActorType(
  merchant: { id?: string } | undefined,
  apiKeyIdentity: { id?: string } | undefined,
): ActorType {
  if (apiKeyIdentity) return ActorType.ADMIN;
  return merchant ? ActorType.MERCHANT : ActorType.SYSTEM;
}
```

- [ ] **Step 2: Verify build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator/src/audit/infrastructure/interceptors/audit.interceptor.ts
git commit -m "feat: audit interceptor resolves actor identity from API key"
```

---

### Task 10: Key Generation Script

**Files:**
- Create: `scripts/generate-api-keys.ts`

- [ ] **Step 1: Create the key generation script**

```typescript
// scripts/generate-api-keys.ts
import { createHash, randomBytes, randomUUID } from 'crypto';

const names = process.argv.slice(2);

if (names.length === 0) {
  console.error('Usage: npx ts-node scripts/generate-api-keys.ts <name1> <name2> ...');
  console.error('Example: npx ts-node scripts/generate-api-keys.ts admin-default slack-bot');
  process.exit(1);
}

console.log('=== Generated API Keys ===\n');
console.log('⚠️  Save the plaintext keys NOW — they cannot be recovered.\n');

const sqlValues: string[] = [];

for (const name of names) {
  const plaintext = randomBytes(32).toString('hex');
  const hash = createHash('sha256').update(plaintext).digest('hex');
  // Generate a UUIDv7-compatible ID (timestamp-based for ordering)
  const id = randomUUID();

  console.log(`Name:      ${name}`);
  console.log(`Plaintext: ${plaintext}`);
  console.log(`Hash:      ${hash}`);
  console.log('');

  sqlValues.push(
    `  ('${id}', '${name}', '${hash}', true, now())`,
  );
}

console.log('=== SQL for migration ===\n');
console.log(`INSERT INTO api_keys (id, name, key_hash, is_active, created_at) VALUES`);
console.log(sqlValues.join(',\n') + ';');
```

- [ ] **Step 2: Test the script**

Run: `npx ts-node scripts/generate-api-keys.ts admin-default slack-bot`
Expected: Outputs plaintext keys, hashes, and SQL INSERT statement.

- [ ] **Step 3: Commit**

```bash
git add scripts/generate-api-keys.ts
git commit -m "feat: add one-off script for generating API key pairs"
```

---

### Task 11: E2E Test Helper & Seed

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/support/helpers/api-key-seed.ts`

- [ ] **Step 1: Create the E2E test helper**

This helper seeds a known test API key into the test database and provides the header helper:

```typescript
// apps/service-game-aggregator-e2e/src/support/helpers/api-key-seed.ts
import { createHash } from 'crypto';

import { prisma } from './prisma';

// Known test API key — 64 hex chars, only used in tests
export const TEST_API_KEY =
  'aaaaaaaabbbbbbbbccccccccddddddddeeeeeeeeffffffff0000000011111111';

const TEST_API_KEY_HASH = createHash('sha256')
  .update(TEST_API_KEY)
  .digest('hex');

export const TEST_API_KEY_ID = '00000000-0000-0000-0000-000000000001';

export function adminHeaders() {
  return { 'x-api-key': TEST_API_KEY };
}

export async function seedTestApiKey(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    INSERT INTO api_keys (id, name, key_hash, is_active, created_at)
    VALUES ('${TEST_API_KEY_ID}', 'test-admin', '${TEST_API_KEY_HASH}', true, now())
    ON CONFLICT (key_hash) DO NOTHING
  `);
}

export async function cleanupTestApiKeys(): Promise<void> {
  await prisma.$executeRawUnsafe(`DELETE FROM api_keys WHERE name = 'test-admin'`);
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/support/helpers/api-key-seed.ts
git commit -m "feat: add E2E test helper for seeding and providing API keys"
```

---

### Task 12: Update E2E Tests

**Files to modify (all in `apps/service-game-aggregator-e2e/src/service-game-aggregator/`):**
- `audit-logs.spec.ts`
- `get-active-shutdowns.spec.ts`
- `get-shutdown-history.spec.ts`
- `get-shutdown-status.spec.ts`
- `lift-shutdown.spec.ts`
- `merchant-games.spec.ts`
- `security-blocking.spec.ts`
- `session-close-all.spec.ts`
- `shutdown-guard.spec.ts`
- `shutdown-initialized.spec.ts`
- `shutdown-report.spec.ts`
- `support/helpers/shutdown-cleanup.ts`

The pattern is the same for every file:

- [ ] **Step 1: Update `shutdown-cleanup.ts` helper**

Replace:
```typescript
const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';

function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}
```

With:
```typescript
import { adminHeaders } from './api-key-seed';
```

Remove the local `adminHeaders` function — import from the shared helper.

- [ ] **Step 2: Update all 11 E2E spec files**

For each spec file, apply the same transformation:

1. Remove the local `ADMIN_API_KEY` constant and `adminHeaders()` function
2. Add imports from the shared helper:
   ```typescript
   import { adminHeaders, seedTestApiKey, cleanupTestApiKeys } from '../support/helpers/api-key-seed';
   ```
   (For files that already import from `../support/helpers/`, add to existing imports)
3. Add `beforeAll` to seed the test API key:
   ```typescript
   beforeAll(async () => {
     await seedTestApiKey();
   });
   ```
   If a `beforeAll` already exists, add `await seedTestApiKey();` as the first line.
4. Add cleanup in `afterAll`:
   ```typescript
   await cleanupTestApiKeys();
   ```
   If an `afterAll` already exists (e.g., `await prisma.$disconnect()`), add `await cleanupTestApiKeys();` before the disconnect.
5. Update any hardcoded wrong-key assertions:
   - Change `{ headers: { 'x-admin-api-key': 'wrong-key' } }` to `{ headers: { 'x-api-key': 'wrong-key' } }`

- [ ] **Step 3: Run E2E tests**

Run: `npx nx test service-game-aggregator-e2e`
Expected: All tests pass.

> **Note:** E2E tests require a running database and the aggregator service. If they can't run locally, verify the test code compiles: `npx nx build service-game-aggregator-e2e` (if a build target exists) or check for TypeScript errors.

- [ ] **Step 4: Commit**

```bash
git add apps/service-game-aggregator-e2e/
git commit -m "feat: update all E2E tests to use DB-seeded API keys with x-api-key header"
```

---

### Task 13: Seed Production Keys (Manual)

> **Note:** Production key seeding is NOT done via migration (migrations run in all environments). Instead, use the generation script + manual SQL execution against the target database.

- [ ] **Step 1: Generate production keys**

Run: `npx ts-node scripts/generate-api-keys.ts admin-default slack-bot`

Save the output — the plaintext keys are shown only once.

- [ ] **Step 2: Execute seed SQL manually against production database**

Copy the SQL INSERT statement from the script output and run it against the production database using your database client (e.g., `psql`, pgAdmin, or similar). Do NOT put this in a migration file.

- [ ] **Step 3: Distribute plaintext keys securely**

Share the plaintext keys with their respective consumers (admin users, Slack bot config) via a secure channel. The keys cannot be recovered from the database.

---

### Task 14: Remove `ADMIN_API_KEY` from `.env` (Manual)

> **Note:** `.env` is gitignored — this is a manual local step, not a commit.

- [ ] **Step 1: Remove the env var**

Remove the `ADMIN_API_KEY=...` line from your local `.env` file.

> **Important:** This is the hard cutover. After this, the old static key no longer works. Ensure production keys from Task 13 have been distributed to all consumers before this step. All team members must also remove `ADMIN_API_KEY` from their local `.env` files.

- [ ] **Step 2: Verify the service starts**

Run: `npx nx serve service-game-aggregator`
Expected: Service starts without errors related to missing `ADMIN_API_KEY`.

---

### Task 15: Final Verification

- [ ] **Step 1: Full build**

Run: `npx nx build service-game-aggregator`
Expected: BUILD SUCCESS

- [ ] **Step 2: Unit tests**

Run: `npx nx test service-game-aggregator`
Expected: All tests pass.

- [ ] **Step 3: E2E tests**

Run: `npx nx test service-game-aggregator-e2e`
Expected: All tests pass.

- [ ] **Step 4: Manual smoke test** (if service is running)

```bash
# Should fail — wrong key
curl -H "x-api-key: wrong-key" http://localhost:1180/api/admin/audit

# Should fail — old header
curl -H "x-admin-api-key: <old-key>" http://localhost:1180/api/admin/audit

# Should succeed — new key from Task 13
curl -H "x-api-key: <new-plaintext-key>" http://localhost:1180/api/admin/audit
```
