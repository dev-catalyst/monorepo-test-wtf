# Event Type Multipliers in Auth Response — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Return per-event-type, per-risk-level multiplier arrays in the `/wallet/authenticate` response so the client knows available multipliers for the current game.

**Architecture:** The aggregator stores `event_types` on the Game table and embeds them in the encrypted session hash. The gateway decrypts the hash, resolves each event type via the MathModelRegistryService, extracts multiplier values per risk level, and returns them in the auth response.

**Tech Stack:** NestJS, Prisma, TypeScript, Jest

---

## File Map

| Action | File | Responsibility |
|--------|------|---------------|
| Modify | `libs/prisma/client-aggregator/schema.prisma` | Add `event_types` column to Game model |
| Modify | `apps/service-game-aggregator/src/game/domain/entities/game.entity.ts` | Add `eventTypes` property |
| Modify | `apps/service-game-aggregator/src/game/infrastructure/persistence/game.mapper.ts` | Map `event_types` DB ↔ entity |
| Modify | `apps/service-game-aggregator/src/game/infrastructure/persistence/game.mapper.spec.ts` | Test new mapping |
| Modify | `apps/service-game-aggregator/src/game/application/commands/init-game-session.command.ts` | Include `event_types` in session hash |
| Modify | `apps/service-game-aggregator/src/game/application/commands/init-game-session.command.spec.ts` | Test hash includes `event_types` |
| Modify | `apps/service-game-gateway/src/common/infrastructure/services/session-context.service.ts` | Add `event_types` to `SessionParams` and `ISessionContext` |
| Modify | `apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts` | Add `getMultipliersByRiskLevel` to `IMathModel` |
| Modify | `apps/service-game-gateway/src/game-round/infrastructure/services/abstract-math-model.ts` | Implement `getMultipliersByRiskLevel()` |
| Modify | `apps/service-game-gateway/src/game-round/infrastructure/services/math-model-registry.service.ts` | Add `getMultipliers(eventType)` method |
| Modify | `apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.ts` | Add `event_types` to output, resolve multipliers |
| Modify | `apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.spec.ts` | Test event_types in auth response |
| Modify | `libs/game-client/src/types.ts` | Add `event_types` to `AuthenticateResponse` |

---

### Task 1: Add `event_types` column to Prisma schema and generate client

**Files:**
- Modify: `libs/prisma/client-aggregator/schema.prisma:14-35`

- [ ] **Step 1: Add `event_types` field to Game model**

In `libs/prisma/client-aggregator/schema.prisma`, add after line 28 (`bet_limits`):

```prisma
  event_types String[] @default([])
```

- [ ] **Step 2: Generate Prisma client**

Run: `npm run prisma:generate`
Expected: All three Prisma clients regenerated successfully.

- [ ] **Step 3: Create migration**

Run: `npx prisma migrate dev --name add_game_event_types --schema libs/prisma/client-aggregator/schema.prisma`
Expected: Migration created successfully.

- [ ] **Step 4: Commit**

```bash
git add libs/prisma/client-aggregator/schema.prisma libs/prisma/client-aggregator/migrations/
git commit -m "feat(WTF-185): add event_types column to Game table"
```

---

### Task 2: Update Game entity and mapper in aggregator

**Files:**
- Modify: `apps/service-game-aggregator/src/game/domain/entities/game.entity.ts`
- Modify: `apps/service-game-aggregator/src/game/infrastructure/persistence/game.mapper.ts`
- Modify: `apps/service-game-aggregator/src/game/infrastructure/persistence/game.mapper.spec.ts`

- [ ] **Step 1: Write failing test for mapper**

Add to `apps/service-game-aggregator/src/game/infrastructure/persistence/game.mapper.spec.ts`, inside the `toDto` describe block, after the existing tests:

```typescript
    it('maps event_types array', () => {
      const entity: GameEntity = {
        id: 'game-1',
        name: 'Test Game',
        image: 'img.png',
        type: 'slots',
        is_encrypted: false,
        url: null,
        currencies: [],
        created_at: new Date(),
        updated_at: new Date(),
        min_bet: new Prisma.Decimal(1),
        max_bet: new Prisma.Decimal(1000),
        bet_limits: null,
        event_types: ['FLUSH_EVENT'],
      };

      const game = GameMapper.toDto(entity);

      expect(game.eventTypes).toEqual(['FLUSH_EVENT']);
    });

    it('maps empty event_types to empty array', () => {
      const entity: GameEntity = {
        id: 'game-1',
        name: 'Test Game',
        image: 'img.png',
        type: 'slots',
        is_encrypted: false,
        url: null,
        currencies: [],
        created_at: new Date(),
        updated_at: new Date(),
        min_bet: new Prisma.Decimal(1),
        max_bet: new Prisma.Decimal(1000),
        bet_limits: null,
        event_types: [],
      };

      const game = GameMapper.toDto(entity);

      expect(game.eventTypes).toEqual([]);
    });
```

Add import at the top of the spec file:

```typescript
import { Prisma } from '@wtfstudios/db-client-aggregator';
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx nx test service-game-aggregator --testPathPattern=game.mapper.spec`
Expected: FAIL — `eventTypes` property does not exist on Game entity.

- [ ] **Step 3: Update Game entity**

In `apps/service-game-aggregator/src/game/domain/entities/game.entity.ts`:

Add private field after `_betLimits` (line 14):

```typescript
  private readonly _eventTypes: string[];
```

Add to constructor params (after `betLimits?: RiskLevelBetLimits;`):

```typescript
    eventTypes?: string[];
```

Add to constructor body (after `this._betLimits = betLimits;`):

```typescript
    this._eventTypes = eventTypes || [];
```

Add getter (after the `betLimits` getter):

```typescript
  get eventTypes(): string[] {
    return this._eventTypes;
  }
```

- [ ] **Step 4: Update Game mapper**

In `apps/service-game-aggregator/src/game/infrastructure/persistence/game.mapper.ts`:

Add `event_types` to the destructured entity (line 20, after `bet_limits`):

```typescript
      event_types,
```

Add `eventTypes` to the `new Game()` call (after `betLimits`):

```typescript
      eventTypes: event_types,
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx nx test service-game-aggregator --testPathPattern=game.mapper.spec`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add apps/service-game-aggregator/src/game/domain/entities/game.entity.ts apps/service-game-aggregator/src/game/infrastructure/persistence/game.mapper.ts apps/service-game-aggregator/src/game/infrastructure/persistence/game.mapper.spec.ts
git commit -m "feat(WTF-185): add eventTypes to Game entity and mapper"
```

---

### Task 3: Include `event_types` in session hash (aggregator)

**Files:**
- Modify: `apps/service-game-aggregator/src/game/application/commands/init-game-session.command.ts:227-233`
- Modify: `apps/service-game-aggregator/src/game/application/commands/init-game-session.command.spec.ts`

- [ ] **Step 1: Write failing test**

Add to `apps/service-game-aggregator/src/game/application/commands/init-game-session.command.spec.ts`, inside the `successful session creation` describe block:

```typescript
    it('includes event_types in encrypted session hash', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({
        gameId: 'game-1',
        isEncrypted: true,
        eventTypes: ['FLUSH_EVENT'],
      });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      await command.execute(DEFAULT_INPUT);

      const encryptCall = securityService.encrypt.mock.calls[0][0];
      const parsed = JSON.parse(encryptCall);
      expect(parsed.event_types).toEqual(['FLUSH_EVENT']);
    });

    it('includes empty event_types when game has none', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({
        gameId: 'game-1',
        isEncrypted: true,
        eventTypes: [],
      });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      await command.execute(DEFAULT_INPUT);

      const encryptCall = securityService.encrypt.mock.calls[0][0];
      const parsed = JSON.parse(encryptCall);
      expect(parsed.event_types).toEqual([]);
    });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx nx test service-game-aggregator --testPathPattern=init-game-session.command.spec`
Expected: FAIL — `parsed.event_types` is undefined.

- [ ] **Step 3: Add `event_types` to gameParams**

In `apps/service-game-aggregator/src/game/application/commands/init-game-session.command.ts`, modify the `gameParams` object (lines 227-233):

```typescript
    const gameParams = {
      currency,
      game_id: game.gameId,
      player_id,
      merchant_id: merchantId,
      session_id: session.gameSessionId,
      event_types: game.eventTypes,
    };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx nx test service-game-aggregator --testPathPattern=init-game-session.command.spec`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/service-game-aggregator/src/game/application/commands/init-game-session.command.ts apps/service-game-aggregator/src/game/application/commands/init-game-session.command.spec.ts
git commit -m "feat(WTF-185): include event_types in encrypted session hash"
```

---

### Task 4: Add `event_types` to `SessionParams` and `SessionContext` (gateway)

**Files:**
- Modify: `apps/service-game-gateway/src/common/infrastructure/services/session-context.service.ts`

- [ ] **Step 1: Add `event_types` to `SessionParams` interface**

In `apps/service-game-gateway/src/common/infrastructure/services/session-context.service.ts`, add after `bet_limits` (line 12):

```typescript
  event_types?: string[];
```

- [ ] **Step 2: Add `eventTypes` to `ISessionContext` interface**

Add after the `betLimits` getter (line 23):

```typescript
  readonly eventTypes: string[];
```

- [ ] **Step 3: Add getter to `SessionContext` class**

Add after the `betLimits` getter (after line 69):

```typescript
  get eventTypes(): string[] {
    return this.getSessionParams().event_types ?? [];
  }
```

- [ ] **Step 4: Run existing tests to verify nothing is broken**

Run: `npx nx test service-game-gateway --testPathPattern=session-context.service.spec`
Expected: PASS — existing tests should still pass since `event_types` is optional.

- [ ] **Step 5: Commit**

```bash
git add apps/service-game-gateway/src/common/infrastructure/services/session-context.service.ts
git commit -m "feat(WTF-185): add event_types to SessionParams and SessionContext"
```

---

### Task 5: Add `getMultipliersByRiskLevel()` to math model interface and implementation

**Files:**
- Modify: `apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts`
- Modify: `apps/service-game-gateway/src/game-round/infrastructure/services/abstract-math-model.ts`

- [ ] **Step 1: Write failing test**

Create test in `apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/abstract-math-model.spec.ts` (if it doesn't exist, add a new describe block; if it does, add to it):

```typescript
import { RiskLevel } from '@wtfstudios/common';

import { AbstractMathModel, type MathModelData } from '../abstract-math-model';

const TEST_MODEL: MathModelData<RiskLevel> = {
  name: 'Test Model',
  version: '1.0.0',
  targetRTP: 0.94,
  hash: '', // Will be computed
  riskLevelTables: {
    [RiskLevel.LOW]: [
      { outcome: 'Win 1', multiplier: 2, probability: 0.5 },
      { outcome: 'Win 2', multiplier: 5, probability: 0.5 },
    ],
    [RiskLevel.MEDIUM]: [
      { outcome: 'Win 1', multiplier: 3, probability: 0.4 },
      { outcome: 'Win 2', multiplier: 10, probability: 0.6 },
    ],
    [RiskLevel.HIGH]: [
      { outcome: 'Win 1', multiplier: 1, probability: 0.7 },
      { outcome: 'Win 2', multiplier: 25, probability: 0.3 },
    ],
  },
  riskLevelConfig: {
    defaultLevel: RiskLevel.MEDIUM,
    availableLevels: [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH],
  },
};

class TestMathModel extends AbstractMathModel {
  protected readonly modelData = TEST_MODEL;

  getEventType(): string {
    return 'TEST_EVENT';
  }
}

describe('AbstractMathModel.getMultipliersByRiskLevel', () => {
  let model: TestMathModel;

  beforeEach(() => {
    model = new TestMathModel();
  });

  it('returns multiplier arrays keyed by risk level', () => {
    const result = model.getMultipliersByRiskLevel();

    expect(result).toEqual({
      [RiskLevel.LOW]: [2, 5],
      [RiskLevel.MEDIUM]: [3, 10],
      [RiskLevel.HIGH]: [1, 25],
    });
  });

  it('returns values in the same order as the probability table', () => {
    const result = model.getMultipliersByRiskLevel();

    expect(result[RiskLevel.LOW]).toEqual([2, 5]);
    expect(result[RiskLevel.HIGH]).toEqual([1, 25]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx nx test service-game-gateway --testPathPattern=abstract-math-model.spec`
Expected: FAIL — `getMultipliersByRiskLevel` is not a function.

- [ ] **Step 3: Add to IMathModel interface**

In `apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts`, add to `IMathModel` interface (after `play` method):

```typescript
  getMultipliersByRiskLevel(): Record<string, number[]>;
```

- [ ] **Step 4: Implement in AbstractMathModel**

In `apps/service-game-gateway/src/game-round/infrastructure/services/abstract-math-model.ts`, add method after `play()` (after line 115):

```typescript
  getMultipliersByRiskLevel(): Record<string, number[]> {
    const result: Record<string, number[]> = {};

    for (const level of this.modelData.riskLevelConfig.availableLevels) {
      const table = this.modelData.riskLevelTables[level];
      if (table) {
        result[level] = table.map((entry) => entry.multiplier);
      }
    }

    return result;
  }
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx nx test service-game-gateway --testPathPattern=abstract-math-model.spec`
Expected: PASS

- [ ] **Step 6: Verify existing math model tests still pass**

Run: `npx nx test service-game-gateway --testPathPattern=math-model`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts apps/service-game-gateway/src/game-round/infrastructure/services/abstract-math-model.ts apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/abstract-math-model.spec.ts
git commit -m "feat(WTF-185): add getMultipliersByRiskLevel to math model"
```

---

### Task 6: Add `getMultipliers()` to MathModelRegistryService

**Files:**
- Modify: `apps/service-game-gateway/src/game-round/infrastructure/services/math-model-registry.service.ts`
- Modify: `apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/math-model-registry.service.spec.ts`

- [ ] **Step 1: Write failing test**

Add to `apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/math-model-registry.service.spec.ts`, inside the existing describe block:

```typescript
  describe('getMultipliers', () => {
    it('returns multipliers for a known event type', () => {
      const result = registry.getMultipliers('FLUSH_EVENT');

      expect(result).not.toBeNull();
      expect(result).toHaveProperty('LOW');
      expect(result).toHaveProperty('MEDIUM');
      expect(result).toHaveProperty('HIGH');
      expect(Array.isArray(result!['LOW'])).toBe(true);
      expect(Array.isArray(result!['MEDIUM'])).toBe(true);
      expect(Array.isArray(result!['HIGH'])).toBe(true);
    });

    it('returns null for an unknown event type', () => {
      const result = registry.getMultipliers('UNKNOWN_EVENT');

      expect(result).toBeNull();
    });
  });
```

Note: Adjust the test setup based on what the existing spec file looks like — it may already have a `registry` variable and mock models. If the existing spec creates mock models, add `getMultipliersByRiskLevel` to the mock:

```typescript
getMultipliersByRiskLevel: jest.fn().mockReturnValue({
  LOW: [2, 5],
  MEDIUM: [3, 10],
  HIGH: [1, 25],
}),
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx nx test service-game-gateway --testPathPattern=math-model-registry.service.spec`
Expected: FAIL — `getMultipliers` is not a function.

- [ ] **Step 3: Add `getMultipliers` to `IMathModelService` interface**

In `apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts`, add to `IMathModelService`:

```typescript
  getMultipliers(eventType: string): Record<string, number[]> | null;
```

- [ ] **Step 4: Implement in MathModelRegistryService**

In `apps/service-game-gateway/src/game-round/infrastructure/services/math-model-registry.service.ts`, add after the `computeResult` method:

```typescript
  getMultipliers(eventType: string): Record<string, number[]> | null {
    const model = this._models.get(eventType);
    if (!model) {
      return null;
    }
    return model.getMultipliersByRiskLevel();
  }
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx nx test service-game-gateway --testPathPattern=math-model-registry.service.spec`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts apps/service-game-gateway/src/game-round/infrastructure/services/math-model-registry.service.ts apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/math-model-registry.service.spec.ts
git commit -m "feat(WTF-185): add getMultipliers to MathModelRegistryService"
```

---

### Task 7: Add `event_types` to authenticate response (gateway)

**Files:**
- Modify: `apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.ts`
- Modify: `apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.spec.ts`

- [ ] **Step 1: Write failing tests**

Add to `apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.spec.ts`:

Add a `mockMathModelService` to the `beforeEach`:

```typescript
  let mockMathModelService: { getMultipliers: jest.Mock };
```

Inside `beforeEach`, add:

```typescript
    mockMathModelService = {
      getMultipliers: jest.fn().mockReturnValue(null),
    };
```

Update the mock session context to include `eventTypes`:

```typescript
    mockSessionContext = {
      currency: Currency.USD,
      gameId: 'game-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      sessionId: 'session-1',
      betLimits: null,
      eventTypes: [],
    };
```

Update the query construction to inject the math model service:

```typescript
    query = new AuthenticateSessionQuery(
      mockSessionContext as any,
      mockMathModelService as any,
    );
```

Add new test cases:

```typescript
  it('should include event_types when session has event types with known models', async () => {
    mockSessionContext.eventTypes = ['FLUSH_EVENT'];
    mockMathModelService.getMultipliers.mockReturnValue({
      LOW: [0.25, 0.5, 1, 2, 5, 10, 25, 50],
      MEDIUM: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100],
      HIGH: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250],
    });

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.event_types).toEqual({
      FLUSH_EVENT: {
        LOW: [0.25, 0.5, 1, 2, 5, 10, 25, 50],
        MEDIUM: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100],
        HIGH: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250],
      },
    });
    expect(mockMathModelService.getMultipliers).toHaveBeenCalledWith('FLUSH_EVENT');
  });

  it('should omit event_types when session has no event types', async () => {
    mockSessionContext.eventTypes = [];

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.event_types).toBeUndefined();
  });

  it('should skip unknown event types silently', async () => {
    mockSessionContext.eventTypes = ['UNKNOWN_EVENT', 'FLUSH_EVENT'];
    mockMathModelService.getMultipliers
      .mockReturnValueOnce(null)
      .mockReturnValueOnce({
        LOW: [2, 5],
        MEDIUM: [3, 10],
        HIGH: [1, 25],
      });

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.event_types).toEqual({
      FLUSH_EVENT: {
        LOW: [2, 5],
        MEDIUM: [3, 10],
        HIGH: [1, 25],
      },
    });
  });

  it('should omit event_types when all event types are unknown', async () => {
    mockSessionContext.eventTypes = ['UNKNOWN_EVENT'];
    mockMathModelService.getMultipliers.mockReturnValue(null);

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.event_types).toBeUndefined();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx nx test service-game-gateway --testPathPattern=authenticate-session.query.spec`
Expected: FAIL — constructor doesn't accept math model service, `event_types` not in output.

- [ ] **Step 3: Update `AuthenticateSessionQueryOutput`**

In `apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.ts`, add after `bet_limits` (after line 108):

```typescript
  @ApiProperty({
    description:
      'Per-event-type multiplier arrays keyed by risk level',
    type: 'object',
    example: {
      FLUSH_EVENT: {
        LOW: [0.25, 0.5, 1, 2, 5, 10, 25, 50],
        MEDIUM: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100],
        HIGH: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250],
      },
    },
    nullable: true,
  })
  @IsOptional()
  event_types?: Record<string, Record<string, number[]>>;
```

- [ ] **Step 4: Inject MathModelService and resolve multipliers**

Update the constructor to inject `IMathModelService`:

```typescript
import { type IMathModelService } from '../../../game-round/application/boundaries/math-model.interface';
```

Add to constructor (after `_sessionContext`):

```typescript
    @Inject(ServiceToken.MATH_MODEL)
    private readonly _mathModelService: IMathModelService,
```

Add the `ServiceToken.MATH_MODEL` import if not already present — it should be in `../../../common/di-tokens`.

Update `implementation()` method — add after the `bet_limits` block (after line 141) and before the `gameRound` query:

```typescript
    // Event type multipliers from math models (optional)
    const { eventTypes } = this._sessionContext;
    if (eventTypes.length > 0) {
      const eventTypesResult: Record<string, Record<string, number[]>> = {};

      for (const eventType of eventTypes) {
        const multipliers = this._mathModelService.getMultipliers(eventType);
        if (multipliers) {
          eventTypesResult[eventType] = multipliers;
        }
      }

      if (Object.keys(eventTypesResult).length > 0) {
        response.event_types = eventTypesResult;
      }
    }
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx nx test service-game-gateway --testPathPattern=authenticate-session.query.spec`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.ts apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.spec.ts
git commit -m "feat(WTF-185): return event_types multipliers in authenticate response"
```

---

### Task 8: Update game-client types

**Files:**
- Modify: `libs/game-client/src/types.ts`

- [ ] **Step 1: Add `event_types` to `AuthenticateResponse`**

In `libs/game-client/src/types.ts`, update the `AuthenticateResponse` interface (lines 32-37):

```typescript
export interface AuthenticateResponse {
  currency: string;
  session_id: string;
  latest_round?: LatestRoundResponse;
  bet_limits?: RiskLevelBetLimits;
  event_types?: Record<string, Record<string, number[]>>;
}
```

- [ ] **Step 2: Build to verify types are valid**

Run: `npx nx build game-client`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add libs/game-client/src/types.ts
git commit -m "feat(WTF-185): add event_types to AuthenticateResponse type"
```

---

### Task 9: Build and verify

- [ ] **Step 1: Build aggregator**

Run: `npx nx build service-game-aggregator`
Expected: PASS

- [ ] **Step 2: Build gateway**

Run: `npx nx build service-game-gateway`
Expected: PASS

- [ ] **Step 3: Run aggregator tests**

Run: `npx nx test service-game-aggregator`
Expected: PASS

- [ ] **Step 4: Run gateway tests**

Run: `npx nx test service-game-gateway`
Expected: PASS

- [ ] **Step 5: Final commit (if any fixups needed)**

```bash
git add -A
git commit -m "feat(WTF-185): verify builds and tests pass"
```
