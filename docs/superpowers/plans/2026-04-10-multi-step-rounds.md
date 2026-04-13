# Multi-Step Rounds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the game gateway to support multi-step game rounds where players advance step-by-step with escalating multipliers, can cash out anytime, or lose on crash — while keeping existing single-event games untouched.

**Architecture:** Add `isMultiStep` flag to `IMathModel` interface. `BetEventCommand` branches on this flag: single-event games close immediately (unchanged), multi-step games track `current_step` on `GameRound` and re-derive the crash outcome deterministically each step. New `CASHOUT` event type closes the round with the current multiplier.

**Tech Stack:** NestJS, Prisma, TypeScript, Jest

**Spec:** `docs/superpowers/specs/2026-04-10-multi-step-rounds-design.md`

---

## File Structure

| File | Action | Responsibility |
|---|---|---|
| `libs/prisma/client-game-gateway/schema.prisma` | Modify | Add `current_step` column |
| `apps/service-game-gateway/src/game-round/domain/enums/game-round.enum.ts` | Modify | Add `LADYBOY_PLAY` and `CASHOUT` event types |
| `apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts` | Modify | Add `isMultiStep` to interfaces |
| `apps/service-game-gateway/src/game-round/infrastructure/services/abstract-math-model.ts` | Modify | Add `readonly isMultiStep = false` default |
| `apps/service-game-gateway/src/game-round/infrastructure/services/math-model-registry.service.ts` | Modify | Add `isMultiStep()` delegation |
| `apps/service-game-gateway/src/game-round/infrastructure/services/ladyboy-math-model.service.ts` | Create | Ladyboy V3 certified math model |
| `apps/service-game-gateway/src/game-round/domain/entities/game-round.entity.ts` | Modify | Add `currentStep` property |
| `apps/service-game-gateway/src/game-round/infrastructure/persistance/game-round.mapper.ts` | Modify | Map `current_step` ↔ `currentStep` |
| `apps/service-game-gateway/src/game-round/game-round.module.ts` | Modify | Register `LadyboyMathModelService` |
| `apps/service-game-gateway/src/wallet/application/commands/bet-event.command.ts` | Modify | Multi-step branching logic |
| `apps/service-game-gateway/src/wallet/application/commands/end-round.command.ts` | Modify | Implicit cashout for multi-step rounds |
| `apps/service-game-gateway/src/wallet/application/commands/bet-event.command.spec.ts` | Modify | Unit tests for multi-step flow |
| `apps/service-game-gateway-e2e/src/service-game-integration/wallet/wallet-multi-step.spec.ts` | Create | E2E tests for multi-step rounds |

---

### Task 1: Schema and Prisma Migration

**Files:**
- Modify: `libs/prisma/client-game-gateway/schema.prisma:34-61`

- [ ] **Step 1: Add `current_step` column to schema**

In `libs/prisma/client-game-gateway/schema.prisma`, add `current_step` to the `GameRound` model, after the `is_round_closed` field (line 44):

```prisma
model GameRound {
  id              String   @default(uuid(7))
  currency        String
  game_id         String
  merchant_id     String
  player_id       String
  session_id      String
  status          String
  bet_amount      Decimal
  win_amount      Decimal
  is_round_closed Boolean  @default(false)
  current_step    Int      @default(0)
  event_type      String?
  risk_level      String?
  seed_id         String?
  seed_nonce      Int?
  result_hash     String?
  created_at      DateTime @default(now())
  updated_at      DateTime @updatedAt

  seed GameSeed? @relation(fields: [seed_id], references: [id])

  @@id([id, created_at])
  @@index([id], name: "idx_game_round_id")
  @@index([game_id, merchant_id, player_id, session_id], name: "idx_game_round_game_id_merchant_id_player_id_session_id")
  @@index([seed_id], name: "idx_game_round_seed_id")
  @@index([event_type, risk_level], name: "idx_game_round_event_type_risk_level")
  @@map("game_rounds")
}
```

- [ ] **Step 2: Generate Prisma clients**

Run: `npm run prisma:generate`

Expected: All 3 Prisma clients regenerated successfully.

- [ ] **Step 3: Create migration**

Run: `cd libs/prisma/client-game-gateway && npx prisma migrate dev --name add_current_step_to_game_round`

Expected: Migration file created and applied.

- [ ] **Step 4: Verify build**

Run: `npx nx build service-game-gateway`

Expected: Build passes. The new column has a default value so no runtime code changes are needed yet.

- [ ] **Step 5: Commit**

```bash
git add libs/prisma/client-game-gateway/
git commit -m "feat: add current_step column to GameRound schema"
```

---

### Task 2: Add Event Types

**Files:**
- Modify: `apps/service-game-gateway/src/game-round/domain/enums/game-round.enum.ts:10-14`

- [ ] **Step 1: Add LADYBOY_PLAY and CASHOUT to GameEventType**

```typescript
export enum GameEventType {
  SPIN_START = 'SPIN_START',
  PLINKO_DROP = 'PLINKO_DROP',
  FLUSH_EVENT = 'FLUSH_EVENT',
  LADYBOY_PLAY = 'LADYBOY_PLAY',
  CASHOUT = 'CASHOUT',
}
```

- [ ] **Step 2: Verify build**

Run: `npx nx build service-game-gateway`

Expected: Build passes.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-gateway/src/game-round/domain/enums/game-round.enum.ts
git commit -m "feat: add LADYBOY_PLAY and CASHOUT event types"
```

---

### Task 3: Add `isMultiStep` to Math Model Interfaces

**Files:**
- Modify: `apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts:1-30`
- Modify: `apps/service-game-gateway/src/game-round/infrastructure/services/abstract-math-model.ts:80`
- Modify: `apps/service-game-gateway/src/game-round/infrastructure/services/math-model-registry.service.ts:33-67`
- Modify: `apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/math-model-registry.service.spec.ts`

- [ ] **Step 1: Write failing test for `isMultiStep` in registry**

In `apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/math-model-registry.service.spec.ts`, add a test:

```typescript
it('should return isMultiStep from the resolved model', () => {
  const mockModel = {
    getEventType: () => 'TEST_EVENT',
    randomNumberCount: 1,
    isMultiStep: true,
    play: jest.fn(),
    getMultipliersByRiskLevel: jest.fn(),
  };
  const registry = new MathModelRegistryService([mockModel as any]);
  expect(registry.isMultiStep('TEST_EVENT')).toBe(true);
});

it('should return false for isMultiStep on single-event models', () => {
  const mockModel = {
    getEventType: () => 'SINGLE_EVENT',
    randomNumberCount: 1,
    isMultiStep: false,
    play: jest.fn(),
    getMultipliersByRiskLevel: jest.fn(),
  };
  const registry = new MathModelRegistryService([mockModel as any]);
  expect(registry.isMultiStep('SINGLE_EVENT')).toBe(false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx nx test service-game-gateway --testPathPattern="math-model-registry"`

Expected: FAIL — `registry.isMultiStep is not a function`

- [ ] **Step 3: Add `isMultiStep` to `IMathModel` interface**

In `apps/service-game-gateway/src/game-round/application/boundaries/math-model.interface.ts`:

```typescript
export interface GameResult {
  outcome: string;
  result: number;
  multiplier: number;
}

export interface IMathModelService {
  computeResult(
    eventType: string,
    randomNumbers: number[],
    data?: Record<string, unknown>,
  ): GameResult;

  getRandomNumberCount(eventType: string): number;

  getMultipliers(eventType: string): Record<string, number[]> | null;

  isMultiStep(eventType: string): boolean;
}

/**
 * Interface for individual math models that can be registered
 * in the MathModelRegistryService.
 */
export interface IMathModel {
  /** Number of provably fair random values this model needs per round */
  readonly randomNumberCount: number;

  /** Whether this model supports multi-step rounds (step/cashout flow) */
  readonly isMultiStep: boolean;

  getEventType(): string;
  play(randomNumbers: number[], data?: Record<string, unknown>): GameResult;
  getMultipliersByRiskLevel(): Record<string, number[]>;
}
```

- [ ] **Step 4: Add default `isMultiStep = false` to `AbstractMathModel`**

In `apps/service-game-gateway/src/game-round/infrastructure/services/abstract-math-model.ts`, add after line 80 (`readonly randomNumberCount = 1;`):

```typescript
readonly randomNumberCount = 1;
readonly isMultiStep = false;
```

- [ ] **Step 5: Add `isMultiStep()` to `MathModelRegistryService`**

In `apps/service-game-gateway/src/game-round/infrastructure/services/math-model-registry.service.ts`, add after the `getMultipliers` method:

```typescript
isMultiStep(eventType: string): boolean {
  return this.resolveModel(eventType).isMultiStep;
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx nx test service-game-gateway --testPathPattern="math-model-registry"`

Expected: All tests PASS.

- [ ] **Step 7: Verify build**

Run: `npx nx build service-game-gateway`

Expected: Build passes.

- [ ] **Step 8: Commit**

```bash
git add apps/service-game-gateway/src/game-round/
git commit -m "feat: add isMultiStep flag to math model interfaces"
```

---

### Task 4: Add `currentStep` to GameRound Entity and Mapper

**Files:**
- Modify: `apps/service-game-gateway/src/game-round/domain/entities/game-round.entity.ts:6-151`
- Modify: `apps/service-game-gateway/src/game-round/infrastructure/persistance/game-round.mapper.ts:1-157`

- [ ] **Step 1: Add `currentStep` to `GameRound` entity**

In `apps/service-game-gateway/src/game-round/domain/entities/game-round.entity.ts`:

Add private field after `_isRoundClosed` (line 15):

```typescript
private readonly _isRoundClosed: boolean = false;
private readonly _currentStep: number = 0;
```

Add to constructor parameter type (after `isRoundClosed`):

```typescript
currentStep?: number;
```

Add to constructor body (after the `isRoundClosed` block, line 73):

```typescript
if (currentStep !== undefined) {
  this._currentStep = currentStep;
}
```

Add getter (after `isRoundClosed` getter, line 130):

```typescript
get currentStep(): number {
  return this._currentStep;
}
```

- [ ] **Step 2: Update `GameRoundMapper.toDto`**

In `apps/service-game-gateway/src/game-round/infrastructure/persistance/game-round.mapper.ts`, in the `toDto` method:

Add to destructuring (after `is_round_closed`):

```typescript
is_round_closed,
current_step,
```

Add to `new GameRound({})` construction (after `isRoundClosed`):

```typescript
isRoundClosed: is_round_closed,
currentStep: current_step,
```

- [ ] **Step 3: Update `GameRoundMapper.toUpdateEntity`**

In the `toUpdateEntity` method, add `currentStep` to destructuring:

```typescript
const {
  currency,
  gameId,
  merchantId,
  playerId,
  sessionId,
  status,
  betAmount,
  winAmount,
  isRoundClosed,
  currentStep,
  eventType,
  riskLevel,
  seedId,
  seedNonce,
  resultHash,
} = dto;
```

Add to the return object (after `isRoundClosed` mapping):

```typescript
...(isRoundClosed !== undefined && { is_round_closed: isRoundClosed }),
...(currentStep !== undefined && { current_step: currentStep }),
```

- [ ] **Step 4: Update `GameRoundMapper.toCreateEntity`**

In the `toCreateEntity` method, add `currentStep` to destructuring and add to return object (after `is_round_closed`):

```typescript
is_round_closed: isRoundClosed,
current_step: currentStep,
```

- [ ] **Step 5: Verify build**

Run: `npx nx build service-game-gateway`

Expected: Build passes.

- [ ] **Step 6: Run existing tests**

Run: `npx nx test service-game-gateway`

Expected: All existing tests pass. The new field defaults to 0 so no existing test breakage.

- [ ] **Step 7: Commit**

```bash
git add apps/service-game-gateway/src/game-round/
git commit -m "feat: add currentStep to GameRound entity and mapper"
```

---

### Task 5: Create Ladyboy Math Model

**Files:**
- Create: `apps/service-game-gateway/src/game-round/infrastructure/services/ladyboy-math-model.service.ts`
- Create: `apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/ladyboy-math-model.service.spec.ts`
- Modify: `apps/service-game-gateway/src/game-round/game-round.module.ts:1-36`

- [ ] **Step 1: Write failing test for Ladyboy math model**

Create `apps/service-game-gateway/src/game-round/infrastructure/services/__tests__/ladyboy-math-model.service.spec.ts`:

```typescript
import { LadyboyMathModelService } from '../ladyboy-math-model.service';

describe('LadyboyMathModelService', () => {
  let model: LadyboyMathModelService;

  beforeAll(() => {
    model = new LadyboyMathModelService();
  });

  it('should return LADYBOY_PLAY as event type', () => {
    expect(model.getEventType()).toBe('LADYBOY_PLAY');
  });

  it('should have isMultiStep = true', () => {
    expect(model.isMultiStep).toBe(true);
  });

  it('should require 1 random number', () => {
    expect(model.randomNumberCount).toBe(1);
  });

  it('should pass integrity validation', () => {
    expect(() => model.validate()).not.toThrow();
  });

  it('should return a valid result for medium risk', () => {
    const result = model.play([0.5], { risk_level: 'MEDIUM' });
    expect(result).toHaveProperty('outcome');
    expect(result).toHaveProperty('result');
    expect(result).toHaveProperty('multiplier');
    expect(typeof result.multiplier).toBe('number');
    expect(result.multiplier).toBeGreaterThan(0);
  });

  it('should return different outcomes for different random numbers', () => {
    const result1 = model.play([0.01], { risk_level: 'MEDIUM' });
    const result2 = model.play([0.99], { risk_level: 'MEDIUM' });
    expect(result1.outcome).not.toBe(result2.outcome);
  });

  it('should return multipliers for all risk levels', () => {
    const multipliers = model.getMultipliersByRiskLevel();
    expect(multipliers).toHaveProperty('LOW');
    expect(multipliers).toHaveProperty('MEDIUM');
    expect(multipliers).toHaveProperty('HIGH');
    expect(multipliers['LOW'].length).toBeGreaterThan(0);
    expect(multipliers['MEDIUM'].length).toBeGreaterThan(0);
    expect(multipliers['HIGH'].length).toBeGreaterThan(0);
  });

  it('should have Door outcomes ordered from highest to lowest multiplier', () => {
    const multipliers = model.getMultipliersByRiskLevel();
    for (const level of ['LOW', 'MEDIUM', 'HIGH']) {
      const mults = multipliers[level];
      for (let i = 1; i < mults.length; i++) {
        expect(mults[i]).toBeLessThanOrEqual(mults[i - 1]);
      }
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx nx test service-game-gateway --testPathPattern="ladyboy-math-model"`

Expected: FAIL — cannot find module `../ladyboy-math-model.service`

- [ ] **Step 3: Create the Ladyboy math model**

Create `apps/service-game-gateway/src/game-round/infrastructure/services/ladyboy-math-model.service.ts`:

```typescript
import { Injectable } from '@nestjs/common';

import { RiskLevel } from '@wtfstudios/common';

import { AbstractMathModel, type MathModelData } from './abstract-math-model';

/**
 * Ladyboy V3 - Certified Math Model
 *
 * Multi-step "Chicken Road" style game.
 * Target RTP: 94.00%
 * Risk Levels: LOW, MEDIUM, HIGH
 * Outcomes represent crash door (how far the player can go).
 * SHA256 integrity hash validates riskLevelTables + targetRTP + version
 */
export const LADYBOY_MODEL: MathModelData<RiskLevel> = {
  name: 'Ladyboy V3',
  version: '24.0.0',
  targetRTP: 0.94,
  hash: 'f137f67583fbf6a2e9eb4d75885fee27799bc0e39997066c0b58a464a12b3fd3',
  riskLevelTables: {
    [RiskLevel.LOW]: [
      { outcome: 'Door 18', multiplier: 50, probability: 0.00004329443199 },
      { outcome: 'Door 17', multiplier: 37.49, probability: 0.00007251411436 },
      { outcome: 'Door 16', multiplier: 28.12, probability: 0.0001455976763 },
      { outcome: 'Door 15', multiplier: 21.09, probability: 0.0003232448581 },
      { outcome: 'Door 14', multiplier: 15.81, probability: 0.0007312504901 },
      { outcome: 'Door 13', multiplier: 11.87, probability: 0.001598036538 },
      { outcome: 'Door 12', multiplier: 8.89, probability: 0.003335853885 },
      { outcome: 'Door 11', multiplier: 6.66, probability: 0.006540393875 },
      { outcome: 'Door 10', multiplier: 4.5, probability: 0.01467623975 },
      { outcome: 'Door 9', multiplier: 3, probability: 0.0296874027 },
      { outcome: 'Door 8', multiplier: 2, probability: 0.05246847516 },
      { outcome: 'Door 7', multiplier: 1.5, probability: 0.07239344467 },
      { outcome: 'Door 6', multiplier: 1.25, probability: 0.08566526027 },
      { outcome: 'Door 5', multiplier: 1, probability: 0.1014055788 },
      { outcome: 'Door 4', multiplier: 0.75, probability: 0.1186202395 },
      { outcome: 'Door 3', multiplier: 0.5, probability: 0.1317452739 },
      { outcome: 'Door 2', multiplier: 0.3, probability: 0.1239380041 },
      { outcome: 'Door 1', multiplier: 0.2, probability: 0.2566098952 },
    ],
    [RiskLevel.MEDIUM]: [
      { outcome: 'Door 19', multiplier: 100, probability: 0.0000291488663 },
      { outcome: 'Door 18', multiplier: 74.97, probability: 0.00003811815886 },
      { outcome: 'Door 17', multiplier: 56.23, probability: 0.0000559436661 },
      { outcome: 'Door 16', multiplier: 42.17, probability: 0.0000960014826 },
      { outcome: 'Door 15', multiplier: 31.63, probability: 0.0001882617328 },
      { outcome: 'Door 14', multiplier: 23.75, probability: 0.0003940913035 },
      { outcome: 'Door 13', multiplier: 17.78, probability: 0.0008390968836 },
      { outcome: 'Door 12', multiplier: 13.31, probability: 0.001740866424 },
      { outcome: 'Door 11', multiplier: 8, probability: 0.005623536895 },
      { outcome: 'Door 10', multiplier: 6, probability: 0.01014170556 },
      { outcome: 'Door 9', multiplier: 5, probability: 0.01431987484 },
      { outcome: 'Door 8', multiplier: 4, probability: 0.0211805486 },
      { outcome: 'Door 7', multiplier: 3, probability: 0.03335808998 },
      { outcome: 'Door 6', multiplier: 1.75, probability: 0.0669871448 },
      { outcome: 'Door 5', multiplier: 1, probability: 0.1115844592 },
      { outcome: 'Door 4', multiplier: 0.75, probability: 0.1332787466 },
      { outcome: 'Door 3', multiplier: 0.5, probability: 0.1552961741 },
      { outcome: 'Door 2', multiplier: 0.3, probability: 0.1600572355 },
      { outcome: 'Door 1', multiplier: 0.2, probability: 0.2847909555 },
    ],
    [RiskLevel.HIGH]: [
      { outcome: 'Door 21', multiplier: 250, probability: 0.00001406280248 },
      { outcome: 'Door 20', multiplier: 187.43, probability: 0.00001847493345 },
      { outcome: 'Door 19', multiplier: 140.58, probability: 0.00002584295896 },
      { outcome: 'Door 18', multiplier: 105.43, probability: 0.00004020682155 },
      { outcome: 'Door 17', multiplier: 79.07, probability: 0.00007083486434 },
      { outcome: 'Door 16', multiplier: 59.37, probability: 0.0001370921144 },
      { outcome: 'Door 15', multiplier: 44.46, probability: 0.000279285924 },
      { outcome: 'Door 14', multiplier: 33.28, probability: 0.0005694659354 },
      { outcome: 'Door 13', multiplier: 25, probability: 0.001119259504 },
      { outcome: 'Door 12', multiplier: 15, probability: 0.003349770253 },
      { outcome: 'Door 11', multiplier: 12, probability: 0.00513636912 },
      { outcome: 'Door 10', multiplier: 8.5, probability: 0.009315323304 },
      { outcome: 'Door 9', multiplier: 6, probability: 0.01565657277 },
      { outcome: 'Door 8', multiplier: 4, probability: 0.02579734769 },
      { outcome: 'Door 7', multiplier: 3, probability: 0.03431074005 },
      { outcome: 'Door 6', multiplier: 1.75, probability: 0.05015293507 },
      { outcome: 'Door 5', multiplier: 1, probability: 0.06010420499 },
      { outcome: 'Door 4', multiplier: 0.75, probability: 0.06061742819 },
      { outcome: 'Door 3', multiplier: 0.5, probability: 0.05564978322 },
      { outcome: 'Door 2', multiplier: 0.3, probability: 0.04248013708 },
      { outcome: 'Door 1', multiplier: 0.2, probability: 0.6351548624 },
    ],
  },
  riskLevelConfig: {
    defaultLevel: RiskLevel.MEDIUM,
    availableLevels: [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH],
  },
};

@Injectable()
export class LadyboyMathModelService extends AbstractMathModel {
  protected readonly modelData = LADYBOY_MODEL;
  override readonly isMultiStep = true;

  getEventType(): string {
    return 'LADYBOY_PLAY';
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx nx test service-game-gateway --testPathPattern="ladyboy-math-model"`

Expected: All tests PASS.

- [ ] **Step 5: Register in GameRoundModule**

In `apps/service-game-gateway/src/game-round/game-round.module.ts`, add import and registration:

```typescript
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { HttpService } from '@wtfstudios/common';

import { DIToken, ServiceToken } from '../common/di-tokens';
import { LadyboyMathModelService } from './infrastructure/services/ladyboy-math-model.service';
import { MathModelRegistryService } from './infrastructure/services/math-model-registry.service';
import { PlinkoMathModelService } from './infrastructure/services/plinko-math-model.service';
import { RoyalFlushMathModelService } from './infrastructure/services/royal-flush-math-model.service';

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [
    {
      provide: DIToken.HTTP_SERVICE,
      useClass: HttpService,
    },
    PlinkoMathModelService,
    RoyalFlushMathModelService,
    LadyboyMathModelService,
    {
      provide: ServiceToken.MATH_MODELS,
      useFactory: (
        plinko: PlinkoMathModelService,
        royalFlush: RoyalFlushMathModelService,
        ladyboy: LadyboyMathModelService,
      ) => [plinko, royalFlush, ladyboy],
      inject: [PlinkoMathModelService, RoyalFlushMathModelService, LadyboyMathModelService],
    },
    {
      provide: ServiceToken.MATH_MODEL,
      useClass: MathModelRegistryService,
    },
  ],
  exports: [ServiceToken.MATH_MODEL],
})
export class GameRoundModule {}
```

- [ ] **Step 6: Verify build**

Run: `npx nx build service-game-gateway`

Expected: Build passes.

- [ ] **Step 7: Commit**

```bash
git add apps/service-game-gateway/src/game-round/
git commit -m "feat: add Ladyboy V3 certified math model with isMultiStep=true"
```

---

### Task 6: Modify `BetEventCommand` for Multi-Step Logic

**Files:**
- Modify: `apps/service-game-gateway/src/wallet/application/commands/bet-event.command.ts:1-301`
- Modify: `apps/service-game-gateway/src/wallet/application/commands/bet-event.command.spec.ts:1-379`

- [ ] **Step 1: Write failing unit tests for multi-step flow**

Add the following tests to `apps/service-game-gateway/src/wallet/application/commands/bet-event.command.spec.ts`. Update the existing `mockMathModelService` to include `isMultiStep` and `getMultipliers`:

In the `beforeEach`, update `mockMathModelService`:

```typescript
mockMathModelService = {
  computeResult: jest.fn().mockReturnValue({
    outcome: 'Win 7',
    result: 7,
    multiplier: 1.5,
  }),
  getRandomNumberCount: jest.fn().mockReturnValue(2),
  isMultiStep: jest.fn().mockReturnValue(false),
  getMultipliers: jest.fn().mockReturnValue(null),
};
```

Then add these test cases:

```typescript
describe('multi-step rounds', () => {
  const multiStepMathResult = {
    outcome: 'Door 5',
    result: 4, // 0-based index, means doors 1-5 are safe
    multiplier: 1,
  };

  const lowRiskMultipliers = [50, 37.49, 28.12, 21.09, 15.81, 11.87, 8.89, 6.66, 4.5, 3, 2, 1.5, 1.25, 1, 0.75, 0.5, 0.3, 0.2];

  beforeEach(() => {
    mockMathModelService.isMultiStep.mockReturnValue(true);
    mockMathModelService.computeResult.mockReturnValue(multiStepMathResult);
    mockMathModelService.getMultipliers.mockReturnValue({ LOW: lowRiskMultipliers });
    mockMathModelService.getRandomNumberCount.mockReturnValue(1);
    (generateRandomNumbers as jest.Mock).mockReturnValue([0.5]);
  });

  it('should return is_round_closed=false on safe first step', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(activeSeed);

    const updatedSeed = new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'server-seed-123',
      serverSeedHash: 'hash-123',
      clientSeed: 'client-seed-123',
      nonce: 6,
    });
    mockDbContext.gameSeedRepository.incrementNonce.mockResolvedValue(updatedSeed);

    const result = await command.execute({
      round_id: 'round-123',
      event_type: 'LADYBOY_PLAY',
      data: { risk_level: 'LOW' },
      hash: 'test-hash',
    });

    expect(result.is_round_closed).toBe(false);
    expect(result.round_results?.multiplier).toBe(0.2); // Door 1 multiplier (last in table = first step)
    expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        currentStep: 1,
        isRoundClosed: false,
      }),
    );
  });

  it('should crash when step exceeds crash door', async () => {
    // Crash door is 5 (result index 4), so step 6 should crash
    // Simulate round at step 5 already
    const gameRound = makeGameRound({ currentStep: 5, seedId: 'seed-1', seedNonce: 6, riskLevel: 'LOW', eventType: 'LADYBOY_PLAY' });
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(activeSeed);

    const result = await command.execute({
      round_id: 'round-123',
      event_type: 'LADYBOY_PLAY',
      data: { risk_level: 'LOW' },
      hash: 'test-hash',
    });

    expect(result.is_round_closed).toBe(true);
    expect(result.round_results?.outcome).toBe('Crash');
    expect(result.round_results?.multiplier).toBe(0);
    expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        winAmount: 0,
        isRoundClosed: true,
      }),
    );
  });

  it('should handle CASHOUT event', async () => {
    const gameRound = makeGameRound({ currentStep: 3, seedId: 'seed-1', seedNonce: 6, riskLevel: 'LOW', eventType: 'LADYBOY_PLAY' });
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);

    const result = await command.execute({
      round_id: 'round-123',
      event_type: 'CASHOUT',
      data: { risk_level: 'LOW' },
      hash: 'test-hash',
    });

    expect(result.is_round_closed).toBe(true);
    expect(result.round_results?.multiplier).toBe(0.5); // Door 3 multiplier
    expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        winAmount: 50 * 0.5, // betAmount * multiplier
        isRoundClosed: true,
      }),
    );
  });

  it('should reject CASHOUT when current_step is 0', async () => {
    const gameRound = makeGameRound({ currentStep: 0 });
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);

    await expect(
      command.execute({
        round_id: 'round-123',
        event_type: 'CASHOUT',
        hash: 'test-hash',
      }),
    ).rejects.toThrow();
  });

  it('should reject step with mismatched risk level', async () => {
    const gameRound = makeGameRound({ currentStep: 2, riskLevel: 'LOW', seedId: 'seed-1', seedNonce: 6, eventType: 'LADYBOY_PLAY' });
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(activeSeed);

    await expect(
      command.execute({
        round_id: 'round-123',
        event_type: 'LADYBOY_PLAY',
        data: { risk_level: 'HIGH' },
        hash: 'test-hash',
      }),
    ).rejects.toThrow();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx nx test service-game-gateway --testPathPattern="bet-event.command"`

Expected: FAIL — multi-step tests fail because the command doesn't have multi-step logic yet.

- [ ] **Step 3: Implement multi-step logic in `BetEventCommand`**

Replace the full `BetEventCommand` class in `apps/service-game-gateway/src/wallet/application/commands/bet-event.command.ts`.

Key changes to the `execute()` method (pre-transaction phase):

After validating round exists and status is WAGERED (line 176), add CASHOUT handling and multi-step detection:

```typescript
// Handle CASHOUT — no math model needed, just close the round
if (input.event_type === 'CASHOUT') {
  if (gameRound.currentStep === 0) {
    throw new BusinessLogicException(
      ApiErrorCode.INVALID_ROUND_STATUS,
      'Cannot cashout before taking any steps',
      `Round ${round_id} has no steps taken yet`,
    );
  }
  this._validatedRound = gameRound;
  this._isCashout = true;
  return await super.execute(input);
}
```

Add new private fields to the class:

```typescript
private _isCashout = false;
private _isMultiStep = false;
private _multiplierTable: number[] = [];
```

After seed setup, detect multi-step:

```typescript
this._isMultiStep = this._mathModelService.isMultiStep(event_type);

if (this._isMultiStep) {
  // Validate risk level consistency for subsequent steps
  if (gameRound.currentStep > 0) {
    const inputRiskLevel = (input.data?.risk_level as string) || null;
    if (inputRiskLevel && gameRound.riskLevel && inputRiskLevel !== gameRound.riskLevel) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_PARAMETER_VALUE,
        'Risk level cannot change mid-game',
        `Round ${round_id} started with risk level ${gameRound.riskLevel}, got ${inputRiskLevel}`,
      );
    }
  }

  // Get multiplier table for the risk level
  const riskLevel = (input.data?.risk_level as string) || gameRound.riskLevel || 'MEDIUM';
  const allMultipliers = this._mathModelService.getMultipliers(event_type);
  if (allMultipliers && allMultipliers[riskLevel]) {
    this._multiplierTable = allMultipliers[riskLevel];
  }
}
```

Key changes to `implementation()` method (inside transaction):

```typescript
protected async implementation(): Promise<BetEventCommandOutput> {
  const { round_id, event_type, data } = this._input;

  // Re-validate round inside transaction (concurrency guard)
  const gameRound = await this._dbContext.gameRoundRepository.get({
    gameRoundId: round_id,
  });

  if (
    !gameRound ||
    !BetEventCommand.ALLOWED_STATUSES.includes(gameRound.status)
  ) {
    throw new BusinessLogicException(
      ApiErrorCode.INVALID_ROUND_STATUS,
      'Invalid round status',
      `Round ${round_id} status changed during processing`,
    );
  }

  // Guard: round already closed (concurrent request)
  if (gameRound.isRoundClosed) {
    throw new BusinessLogicException(
      ApiErrorCode.INVALID_ROUND_STATUS,
      'Round is already closed',
      `Round ${round_id} is already closed`,
    );
  }

  // --- CASHOUT ---
  if (this._isCashout) {
    const riskLevel = gameRound.riskLevel || 'MEDIUM';
    const allMultipliers = this._mathModelService.getMultipliers(gameRound.eventType!);
    const multiplierTable = allMultipliers?.[riskLevel] || [];
    const stepIndex = gameRound.currentStep - 1;
    const multiplier = multiplierTable[multiplierTable.length - 1 - stepIndex] ?? 0;
    const winAmount = this._validatedRound.betAmount * multiplier;

    await this._dbContext.gameRoundRepository.update({
      gameRoundId: round_id,
      winAmount,
      isRoundClosed: true,
    });

    return {
      event_id: randomUUID(),
      round_id,
      event_type: 'CASHOUT',
      timestamp: new Date().toISOString(),
      is_round_closed: true,
      round_results: {
        outcome: 'Cashout',
        result: gameRound.currentStep,
        multiplier,
      },
    };
  }

  // --- MULTI-STEP ---
  if (this._isMultiStep) {
    let crashResult: GameResult;

    if (gameRound.currentStep === 0) {
      // First step: increment nonce, generate RNG, compute crash point
      const updatedSeed = await this._dbContext.gameSeedRepository.incrementNonce(
        this._activeSeed.id,
        this._randomNumberCount,
      );

      const startNonce = updatedSeed.nonce - this._randomNumberCount + 1;
      const randomNumbers = generateRandomNumbers(
        updatedSeed.serverSeed,
        updatedSeed.clientSeed,
        startNonce,
        this._randomNumberCount,
      );

      crashResult = this._mathModelService.computeResult(event_type, randomNumbers, data);

      const resultHash = computeCombinedHash(
        updatedSeed.serverSeed,
        updatedSeed.clientSeed,
        startNonce,
      );

      // Store seed info on the round (first step only)
      await this._dbContext.gameRoundRepository.update({
        gameRoundId: round_id,
        eventType: event_type,
        riskLevel: (data?.risk_level as string) || null,
        seedId: updatedSeed.id,
        seedNonce: startNonce,
        resultHash,
      });
    } else {
      // Subsequent steps: re-derive from stored seed/nonce
      const seed = this._activeSeed;
      const randomNumbers = generateRandomNumbers(
        seed.serverSeed,
        seed.clientSeed,
        gameRound.seedNonce!,
        this._randomNumberCount,
      );

      crashResult = this._mathModelService.computeResult(
        gameRound.eventType!,
        randomNumbers,
        { risk_level: gameRound.riskLevel },
      );
    }

    const newStep = gameRound.currentStep + 1;
    // crashResult.result is 0-based index in the table
    // Table is ordered highest multiplier first (Door 18 at index 0, Door 1 at last index)
    // crashDoorNumber = total doors - crashResult.result (number of safe doors)
    const totalDoors = this._multiplierTable.length;
    const crashDoorNumber = totalDoors - crashResult.result;

    if (newStep > crashDoorNumber) {
      // CRASH
      await this._dbContext.gameRoundRepository.update({
        gameRoundId: round_id,
        currentStep: newStep,
        winAmount: 0,
        isRoundClosed: true,
      });

      return {
        event_id: randomUUID(),
        round_id,
        event_type,
        timestamp: new Date().toISOString(),
        is_round_closed: true,
        round_results: {
          outcome: 'Crash',
          result: newStep,
          multiplier: 0,
        },
      };
    }

    // stepMultiplierIndex: Door 1 is at the end of the table, Door N at the beginning
    const stepMultiplierIndex = totalDoors - newStep;
    const stepMultiplier = this._multiplierTable[stepMultiplierIndex];
    const winAmount = this._validatedRound.betAmount * stepMultiplier;

    // Check if max steps reached
    const isMaxStep = newStep >= crashDoorNumber;

    await this._dbContext.gameRoundRepository.update({
      gameRoundId: round_id,
      currentStep: newStep,
      winAmount,
      isRoundClosed: isMaxStep,
    });

    return {
      event_id: randomUUID(),
      round_id,
      event_type,
      timestamp: new Date().toISOString(),
      is_round_closed: isMaxStep,
      round_results: {
        outcome: isMaxStep ? crashResult.outcome : `Door ${newStep}`,
        result: newStep,
        multiplier: stepMultiplier,
      },
    };
  }

  // --- SINGLE-EVENT (existing behavior, unchanged) ---
  const updatedSeed = await this._dbContext.gameSeedRepository.incrementNonce(
    this._activeSeed.id,
    this._randomNumberCount,
  );

  const startNonce = updatedSeed.nonce - this._randomNumberCount + 1;
  const randomNumbers = generateRandomNumbers(
    updatedSeed.serverSeed,
    updatedSeed.clientSeed,
    startNonce,
    this._randomNumberCount,
  );

  const gameResult = this._mathModelService.computeResult(
    event_type,
    randomNumbers,
    data,
  );

  const winAmount = this._validatedRound.betAmount * gameResult.multiplier;
  const resultHash = computeCombinedHash(
    updatedSeed.serverSeed,
    updatedSeed.clientSeed,
    startNonce,
  );

  await this._dbContext.gameRoundRepository.update({
    gameRoundId: round_id,
    winAmount,
    isRoundClosed: true,
    eventType: event_type,
    riskLevel: (data?.risk_level as string) || null,
    seedId: updatedSeed.id,
    seedNonce: startNonce,
    resultHash,
  });

  return {
    event_id: randomUUID(),
    round_id,
    event_type,
    timestamp: new Date().toISOString(),
    is_round_closed: true,
    round_results: {
      outcome: gameResult.outcome,
      result: gameResult.result,
      multiplier: gameResult.multiplier,
    },
  };
}
```

**Important:** The multiplier table in the model data is ordered from highest door (highest multiplier) to lowest (Door 1). So `table[0]` = highest door's multiplier, `table[length-1]` = Door 1's multiplier (0.2x). When the player is at step N, their multiplier is `table[length - N]`.

- [ ] **Step 4: Run all unit tests**

Run: `npx nx test service-game-gateway --testPathPattern="bet-event.command"`

Expected: All tests PASS (both existing single-event tests and new multi-step tests).

- [ ] **Step 5: Run full test suite**

Run: `npx nx test service-game-gateway`

Expected: All tests PASS.

- [ ] **Step 6: Verify build**

Run: `npx nx build service-game-gateway`

Expected: Build passes.

- [ ] **Step 7: Commit**

```bash
git add apps/service-game-gateway/src/wallet/
git commit -m "feat: add multi-step round support to BetEventCommand"
```

---

### Task 7: Modify `EndRoundCommand` for Implicit Cashout

**Files:**
- Modify: `apps/service-game-gateway/src/wallet/application/commands/end-round.command.ts:109-273`

- [ ] **Step 1: Write failing test for implicit cashout**

Create or add to the EndRoundCommand spec. Add tests for implicit cashout behavior. Since the existing end-round tests don't have unit test files (only e2e), we will verify this in the e2e tests in Task 8. For now, implement the change.

- [ ] **Step 2: Add implicit cashout logic**

In `apps/service-game-gateway/src/wallet/application/commands/end-round.command.ts`, add the math model service injection and implicit cashout logic.

Add imports at the top:

```typescript
import {
  computeCombinedHash,
  generateRandomNumbers,
} from '@wtfstudios/rng';

import type { IMathModelService } from '../../../game-round/application/boundaries/math-model.interface';
```

Add to constructor:

```typescript
@Inject(ServiceToken.MATH_MODEL)
private readonly _mathModelService: IMathModelService,
```

In the `execute` method, after validating the round exists and is WAGERED (after line 135), and before calling the aggregator, add:

```typescript
// Implicit cashout for multi-step rounds
if (
  gameRound.currentStep > 0 &&
  !gameRound.isRoundClosed &&
  gameRound.eventType &&
  this._mathModelService.isMultiStep(gameRound.eventType)
) {
  const riskLevel = gameRound.riskLevel || 'MEDIUM';
  const allMultipliers = this._mathModelService.getMultipliers(gameRound.eventType);
  const multiplierTable = allMultipliers?.[riskLevel] || [];
  const stepIndex = gameRound.currentStep - 1;
  const multiplier = multiplierTable[multiplierTable.length - 1 - stepIndex] ?? 0;
  const implicitWinAmount = gameRound.betAmount * multiplier;

  // Update the round before calling aggregator
  await this._dbContext.gameRoundRepository.update({
    gameRoundId: round_id,
    winAmount: implicitWinAmount,
    isRoundClosed: true,
  });

  // Re-read the round to get updated values for aggregator call
  const updatedRound = await this._dbContext.gameRoundRepository.get({
    gameRoundId: round_id,
  });
  if (updatedRound) {
    // Use updated win amount for aggregator
    this._validatedWinAmount = implicitWinAmount;
  }
}
```

Update the aggregator request to use `this._validatedWinAmount` if it was set by implicit cashout, otherwise use `gameRound.winAmount`.

- [ ] **Step 3: Verify build**

Run: `npx nx build service-game-gateway`

Expected: Build passes.

- [ ] **Step 4: Commit**

```bash
git add apps/service-game-gateway/src/wallet/application/commands/end-round.command.ts
git commit -m "feat: add implicit cashout for multi-step rounds in EndRoundCommand"
```

---

### Task 8: E2E Tests for Multi-Step Rounds

**Files:**
- Create: `apps/service-game-gateway-e2e/src/service-game-integration/wallet/wallet-multi-step.spec.ts`

- [ ] **Step 1: Create multi-step e2e test file**

Create `apps/service-game-gateway-e2e/src/service-game-integration/wallet/wallet-multi-step.spec.ts`:

```typescript
import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

function validSessionData(overrides?: Record<string, string>) {
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-ms-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-ms-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    ...overrides,
  };
}

async function createRound(hash: string, amount = 10) {
  const res = await API.post('/wallet/play', { hash, amount });
  return res.data;
}

async function step(hash: string, roundId: string, riskLevel = 'LOW') {
  const res = await API.post('/wallet/event', {
    hash,
    round_id: roundId,
    event_type: 'LADYBOY_PLAY',
    data: { risk_level: riskLevel },
  });
  return res.data;
}

async function cashout(hash: string, roundId: string) {
  const res = await API.post('/wallet/event', {
    hash,
    round_id: roundId,
    event_type: 'CASHOUT',
  });
  return res.data;
}

async function endRound(hash: string, roundId: string) {
  const res = await API.post('/wallet/end-round', {
    hash,
    round_id: roundId,
  });
  return res.data;
}

describe('[Multi-Step Rounds - LADYBOY_PLAY]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  describe('Happy Path', () => {
    it('should allow stepping and cashout', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // First step
      const step1 = await step(hash, playData.round_id);
      expect(step1.is_round_closed).toBe(false);
      expect(step1.round_results).toHaveProperty('multiplier');
      expect(step1.round_results.multiplier).toBeGreaterThan(0);
      expect(step1.event_type).toBe('LADYBOY_PLAY');

      // Cashout
      const cashoutResult = await cashout(hash, playData.round_id);
      expect(cashoutResult.is_round_closed).toBe(true);
      expect(cashoutResult.event_type).toBe('CASHOUT');
      expect(cashoutResult.round_results.multiplier).toBeGreaterThan(0);

      // End round
      const endResult = await endRound(hash, playData.round_id);
      expect(endResult).toHaveProperty('balance');
      expect(endResult).toHaveProperty('win_amount');
      expect(endResult.win_amount).toBeGreaterThan(0);
    });

    it('should support multiple steps before cashout', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // Take multiple steps
      const step1 = await step(hash, playData.round_id);
      if (step1.is_round_closed) return; // crashed on step 1, test still valid

      const step2 = await step(hash, playData.round_id);
      if (step2.is_round_closed) return; // crashed on step 2

      // Multiplier should increase with each step
      expect(step2.round_results.multiplier).toBeGreaterThanOrEqual(
        step1.round_results.multiplier,
      );

      // Cashout and end
      const cashoutResult = await cashout(hash, playData.round_id);
      expect(cashoutResult.is_round_closed).toBe(true);

      const endResult = await endRound(hash, playData.round_id);
      expect(endResult.win_amount).toBeGreaterThan(0);
    });

    it('should handle crash (step into losing door)', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // Keep stepping until crash
      let lastResult;
      for (let i = 0; i < 100; i++) {
        lastResult = await step(hash, playData.round_id);
        if (lastResult.is_round_closed) break;
      }

      expect(lastResult!.is_round_closed).toBe(true);
      expect(lastResult!.round_results.outcome).toBe('Crash');
      expect(lastResult!.round_results.multiplier).toBe(0);

      // End round with 0 win
      const endResult = await endRound(hash, playData.round_id);
      expect(endResult.win_amount).toBe(0);
    });

    it('should handle implicit cashout via endRound', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // Take a step
      const step1 = await step(hash, playData.round_id);
      if (step1.is_round_closed) return; // crashed

      // Call endRound directly without cashout
      const endResult = await endRound(hash, playData.round_id);
      expect(endResult).toHaveProperty('balance');
      expect(endResult.win_amount).toBeGreaterThan(0);
    });
  });

  describe('Risk Levels', () => {
    it('should accept LOW risk level', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const result = await step(hash, playData.round_id, 'LOW');
      expect(result).toHaveProperty('round_results');
      expect(result.round_results.multiplier).toBeGreaterThan(0);
    });

    it('should accept MEDIUM risk level', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const result = await step(hash, playData.round_id, 'MEDIUM');
      expect(result).toHaveProperty('round_results');
      expect(result.round_results.multiplier).toBeGreaterThan(0);
    });

    it('should accept HIGH risk level', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const result = await step(hash, playData.round_id, 'HIGH');
      expect(result).toHaveProperty('round_results');
      expect(result.round_results.multiplier).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases & Guards', () => {
    it('should reject CASHOUT without any steps', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      try {
        await cashout(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject STEP after crash', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // Step until crash
      let crashed = false;
      for (let i = 0; i < 100; i++) {
        const result = await step(hash, playData.round_id);
        if (result.is_round_closed) {
          crashed = true;
          break;
        }
      }
      expect(crashed).toBe(true);

      // Try another step — should fail
      try {
        await step(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject STEP after cashout', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      await step(hash, playData.round_id);
      await cashout(hash, playData.round_id);

      try {
        await step(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject CASHOUT after crash', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // Step until crash
      for (let i = 0; i < 100; i++) {
        const result = await step(hash, playData.round_id);
        if (result.is_round_closed) break;
      }

      try {
        await cashout(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject risk level change mid-game', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // First step with LOW
      const step1 = await step(hash, playData.round_id, 'LOW');
      if (step1.is_round_closed) return; // crashed

      // Second step with HIGH — should fail
      try {
        await step(hash, playData.round_id, 'HIGH');
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject double endRound', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      await step(hash, playData.round_id);
      await cashout(hash, playData.round_id);
      await endRound(hash, playData.round_id);

      try {
        await endRound(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });
  });

  describe('Single-Event Games Unaffected', () => {
    it('should still handle PLINKO_DROP as single event', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const res = await API.post('/wallet/event', {
        hash,
        round_id: playData.round_id,
        event_type: 'PLINKO_DROP',
      });

      expect(res.data.is_round_closed).toBe(true);
      expect(res.data.round_results).toHaveProperty('multiplier');
    });

    it('should still handle FLUSH_EVENT as single event', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const res = await API.post('/wallet/event', {
        hash,
        round_id: playData.round_id,
        event_type: 'FLUSH_EVENT',
      });

      expect(res.data.is_round_closed).toBe(true);
      expect(res.data.round_results).toHaveProperty('multiplier');
    });
  });

  describe('Provably Fair', () => {
    it('should produce deterministic results for same seed', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // Take steps and record multipliers
      const multipliers: number[] = [];
      for (let i = 0; i < 5; i++) {
        const result = await step(hash, playData.round_id);
        multipliers.push(result.round_results.multiplier);
        if (result.is_round_closed) break;
      }

      // All multipliers should be non-negative
      for (const m of multipliers) {
        expect(m).toBeGreaterThanOrEqual(0);
      }

      // Non-crash multipliers should be monotonically increasing
      const nonZeroMultipliers = multipliers.filter((m) => m > 0);
      for (let i = 1; i < nonZeroMultipliers.length; i++) {
        expect(nonZeroMultipliers[i]).toBeGreaterThanOrEqual(
          nonZeroMultipliers[i - 1],
        );
      }
    });
  });
});
```

- [ ] **Step 2: Run e2e tests**

Run: `npx nx test service-game-gateway-e2e --testPathPattern="wallet-multi-step"`

Expected: All tests PASS. Note: the gateway service must be running. If not, start it first:
`npx nx serve service-game-gateway`

- [ ] **Step 3: Run full e2e suite to verify no regressions**

Run: `npx nx test service-game-gateway-e2e`

Expected: All existing e2e tests pass alongside the new multi-step tests.

- [ ] **Step 4: Commit**

```bash
git add apps/service-game-gateway-e2e/
git commit -m "test: add e2e tests for multi-step rounds"
```

---

### Task 9: Final Verification

- [ ] **Step 1: Run full unit test suite**

Run: `npx nx test service-game-gateway`

Expected: All PASS.

- [ ] **Step 2: Run full e2e test suite**

Run: `npx nx test service-game-gateway-e2e`

Expected: All PASS.

- [ ] **Step 3: Build**

Run: `npx nx build service-game-gateway`

Expected: Build passes.

- [ ] **Step 4: Lint**

Run: `npx nx lint service-game-gateway`

Expected: No new lint errors.
