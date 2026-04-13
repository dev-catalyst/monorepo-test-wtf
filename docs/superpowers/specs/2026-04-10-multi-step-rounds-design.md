# Multi-Step Rounds for Game Gateway

## Overview

Extend the `service-game-gateway` to support multi-step game rounds (Chicken Road / Ladyboy style) where a player can advance through multiple steps with escalating multipliers, cashing out at any point or losing on a crash. The current single-event-per-round model remains unchanged for existing games (Plinko, Royal Flush).

## Game Mechanic (Chicken Road)

1. Player places a bet via `placeBet`.
2. Player sends `STEP` events repeatedly. Each step either:
   - **Safe** — multiplier increases, player can continue or cash out.
   - **Crash** — player loses entire bet, round closes.
3. Player can send a `CASHOUT` event at any safe step to collect `bet × current step multiplier`.
4. If the player survives all steps, the round auto-closes with the max multiplier.
5. If `endRound` is called mid-game without explicit cashout, it acts as an implicit cashout at the current step.

The crash point is **pre-determined** by the math model on the first step and **re-derived deterministically** on each subsequent step. The client never learns the crash point until the round ends.

## Approach

**Approach A (selected):** Extend `BetEventCommand` with step tracking. Add `current_step` to `GameRound`. The command handles both single-event and multi-step modes, branching based on a new `isMultiStep` property on the math model.

### Why not other approaches

- **Separate `MultiStepEventCommand`**: Would duplicate seed handling, nonce logic, and validation. More code to maintain for marginal separation benefit.
- **Event-sourced `GameRoundEvent` table**: Overkill — full audit trail not needed now. Can be added later if analytics require it.

## Outcome Determination (Option C — Re-derive)

The crash outcome is **never stored** in the database. On each step:

1. Re-generate random numbers from `serverSeed + clientSeed + nonce` (deterministic).
2. Call `play()` on the math model — always returns the same crash outcome.
3. Compare `currentStep` vs crash door number.

This eliminates any risk of leaking the pre-determined result via DB access.

## Certified File Boundary

The following files are certified (GLI-19 compliant) and **must not be modified**:

- `plinko-math-model.service.ts` — Plinko probability tables and event type
- `royal-flush-math-model.service.ts` — Royal Flush probability tables and event type

The following files are safe to modify:

- `math-model.interface.ts` — interfaces
- `abstract-math-model.ts` — add default `isMultiStep = false` (no certified logic touched)
- `math-model-registry.service.ts` — add delegation method
- `bet-event.command.ts` — multi-step branching
- `end-round.command.ts` — implicit cashout
- `schema.prisma` — add column
- `game-round.enum.ts` — add event types

## Detailed Design

### 1. Interface Changes

**`IMathModel`** — add one property:

```typescript
export interface IMathModel {
  readonly randomNumberCount: number;
  readonly isMultiStep: boolean; // NEW — false for single-event, true for multi-step
  getEventType(): string;
  play(randomNumbers: number[], data?: Record<string, unknown>): GameResult;
  getMultipliersByRiskLevel(): Record<string, number[]>;
}
```

**`IMathModelService`** — add one method:

```typescript
export interface IMathModelService {
  computeResult(...): GameResult;
  getRandomNumberCount(eventType: string): number;
  getMultipliers(eventType: string): Record<string, number[]> | null;
  isMultiStep(eventType: string): boolean; // NEW
}
```

**`AbstractMathModel`** — add default:

```typescript
readonly isMultiStep = false; // existing models inherit this
```

### 2. Schema Change

```prisma
model GameRound {
  // ... existing fields ...
  current_step  Int  @default(0)  // NEW
}
```

One migration, backward compatible (default 0, no data migration).

### 3. Event Types

```typescript
enum GameEventType {
  PLINKO_DROP = 'PLINKO_DROP',
  FLUSH_EVENT = 'FLUSH_EVENT',
  LADYBOY_PLAY = 'LADYBOY_PLAY', // NEW
  CASHOUT = 'CASHOUT',            // NEW — generic for any multi-step game
}
```

### 4. `BetEventCommand` Logic

```
execute(input):
  1. Validate round exists, status = WAGERED
  2. Get/create active seed

  IF event_type is CASHOUT:
    → Validate current_step > 0
    → Re-derive crash outcome from stored seed/nonce
    → Get multiplier table for risk level
    → win_amount = bet × multiplierTable[current_step - 1]
    → is_round_closed = true
    → Update round, return result

  IF math model isMultiStep:
    IF current_step === 0 (first step):
      → Increment nonce, generate random numbers
      → Call play() → get crash outcome (e.g., "Door 12", result: 11)
      → Store seed_id, seed_nonce, risk_level, event_type on round
    ELSE (subsequent steps):
      → Re-derive: generateRandomNumbers(stored seed, stored nonce) → play()
      → No nonce increment

    → Increment current_step
    → Get multiplier table for risk level
    → crashDoorNumber = result + 1 (1-based door count from 0-based index)

    → IF current_step > crashDoorNumber:
        win_amount = 0, is_round_closed = true (CRASH)
    → ELIF current_step === max doors in table:
        win_amount = bet × lastMultiplier, is_round_closed = true (MAX WIN)
    → ELSE:
        win_amount = bet × multiplierTable[current_step - 1], is_round_closed = false (SAFE)

    → Update round (current_step, win_amount, is_round_closed)
    → Return result

  ELSE (single-event — existing behavior, unchanged):
    → Increment nonce, generate random numbers
    → Call play() → get result
    → win_amount = bet × multiplier, is_round_closed = true
    → Update round, return result
```

### 5. `EndRoundCommand` Change

Add implicit cashout for multi-step rounds:

```
execute(input):
  ... existing validation ...

  IF round is multi-step AND is_round_closed = false AND current_step > 0:
    → Re-derive crash outcome
    → Get multiplier table
    → win_amount = bet × multiplierTable[current_step - 1]
    → Update round: win_amount, is_round_closed = true

  ... continue with existing aggregator settlement ...
```

### 6. New Math Model File

`ladyboy-math-model.service.ts` — follows the same `AbstractMathModel` pattern:

- `isMultiStep = true`
- `getEventType()` returns `LADYBOY_PLAY`
- Probability tables from certified Ladyboy V3 model
- `randomNumberCount = 1`

### 7. Response Shape

No changes to `BetEventCommandOutput`. The existing shape supports multi-step naturally:

```typescript
{
  event_id: string,
  round_id: string,
  event_type: string,        // "LADYBOY_PLAY" or "CASHOUT"
  timestamp: string,
  is_round_closed: boolean,  // false = safe, true = crash/cashout/max
  round_results: {
    outcome: string,          // "Door 5" (safe), "Crash" (lost), "Cashout" (cashed out)
    result: number,           // current step number
    multiplier: number        // current step multiplier
  }
}
```

## Edge Cases

| Scenario | Behavior |
|---|---|
| Concurrent double STEP | Transaction-level guard: if `is_round_closed = true` on re-validation, reject |
| CASHOUT after crash | `is_round_closed = true` → rejected by status check |
| STEP after cashout | `is_round_closed = true` → rejected by status check |
| Risk level mismatch | If `current_step > 0` and new risk level differs from stored, reject |
| Max steps cleared | Auto-close with max multiplier, `is_round_closed = true` |
| EndRound before any steps | `current_step = 0`, `win_amount = 0`. Settles with aggregator as a zero win. Player forfeits their bet. |
| EndRound mid-game | Implicit cashout at current step multiplier |
| Single-event games | Unchanged — `isMultiStep = false`, existing code path |

## Files Changed

| File | Change |
|---|---|
| `math-model.interface.ts` | Add `isMultiStep` to `IMathModel` and `IMathModelService` |
| `abstract-math-model.ts` | Add `readonly isMultiStep = false` default |
| `math-model-registry.service.ts` | Add `isMultiStep()` delegation method |
| `game-round.enum.ts` | Add `LADYBOY_PLAY` and `CASHOUT` |
| `schema.prisma` | Add `current_step Int @default(0)` to `GameRound` |
| `bet-event.command.ts` | Multi-step branching logic |
| `end-round.command.ts` | Implicit cashout for multi-step rounds |

## Files Created

| File | Purpose |
|---|---|
| `ladyboy-math-model.service.ts` | Certified math model, `isMultiStep = true` |

## E2E Test Cases

All e2e tests follow the existing Jest-based pattern in the monorepo.

### Happy Path

| Test | Flow | Expected |
|---|---|---|
| Full run with cashout | `placeBet` → `STEP` × N → `CASHOUT` → `endRound` | Player receives `bet × step N multiplier`, round COMPLETED |
| Single step cashout | `placeBet` → `STEP` (1) → `CASHOUT` → `endRound` | Player receives `bet × Door 1 multiplier` |
| Crash on step | `placeBet` → `STEP` × N → `STEP` (crash) → `endRound` | `win_amount = 0`, `is_round_closed = true`, round settles with 0 |
| Max steps cleared | `placeBet` → `STEP` × all doors → `endRound` | Auto-closes with max multiplier, player receives max payout |
| Implicit cashout via endRound | `placeBet` → `STEP` × N → `endRound` (no cashout) | Treated as cashout at current step, player receives `bet × step N multiplier` |

### Risk Levels

| Test | Flow | Expected |
|---|---|---|
| Low risk multipliers | `placeBet` → `STEP` with `risk_level: low` → `CASHOUT` | Multiplier matches low risk table |
| Medium risk multipliers | `placeBet` → `STEP` with `risk_level: medium` → `CASHOUT` | Multiplier matches medium risk table |
| High risk multipliers | `placeBet` → `STEP` with `risk_level: high` → `CASHOUT` | Multiplier matches high risk table |

### Edge Cases & Guards

| Test | Flow | Expected |
|---|---|---|
| CASHOUT without any steps | `placeBet` → `CASHOUT` | Rejected — `current_step = 0` |
| STEP after crash | `placeBet` → `STEP` (crash) → `STEP` | Rejected — `is_round_closed = true` |
| STEP after cashout | `placeBet` → `STEP` → `CASHOUT` → `STEP` | Rejected — `is_round_closed = true` |
| CASHOUT after crash | `placeBet` → `STEP` (crash) → `CASHOUT` | Rejected — `is_round_closed = true` |
| Risk level change mid-game | `placeBet` → `STEP` (low) → `STEP` (high) | Rejected — risk level mismatch |
| EndRound before any steps | `placeBet` → `endRound` | Settles with `win_amount = 0`, player forfeits bet |
| Double endRound | `placeBet` → `STEP` → `CASHOUT` → `endRound` → `endRound` | Second call rejected — round already COMPLETED |

### Single-Event Games Unaffected

| Test | Flow | Expected |
|---|---|---|
| Plinko unchanged | `placeBet` → `PLINKO_DROP` → `endRound` | Existing behavior, `is_round_closed = true` on first event |
| Royal Flush unchanged | `placeBet` → `FLUSH_EVENT` → `endRound` | Existing behavior, `is_round_closed = true` on first event |

### Provably Fair Verification

| Test | Flow | Expected |
|---|---|---|
| Deterministic re-derivation | `placeBet` → `STEP` × N → verify all steps produce same crash point | Same seed/nonce always produces same outcome |
| Seed nonce incremented once | `placeBet` → `STEP` × N → check seed nonce | Nonce incremented only on first step, not per step |

## Files NOT Changed (Certified)

| File | Reason |
|---|---|
| `plinko-math-model.service.ts` | Certified, inherits `isMultiStep = false` |
| `royal-flush-math-model.service.ts` | Certified, inherits `isMultiStep = false` |
