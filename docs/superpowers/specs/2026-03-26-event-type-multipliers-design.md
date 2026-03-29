# WTF-185: Event Type Multipliers in Auth Response

## Overview

Return per-event-type, per-risk-level multiplier arrays in the `/wallet/authenticate` response. The aggregator stores which event types a game uses, embeds them in the encrypted session hash, and the gateway resolves multiplier tables from its math models at auth time.

## Response Shape

```json
{
  "currency": "USD",
  "session_id": "abc-123",
  "bet_limits": { "LOW": { "min": 0.1, "max": 1000 } },
  "event_types": {
    "FLUSH_EVENT": {
      "LOW": [0.25, 0.5, 1, 2, 5, 10, 25, 50],
      "MEDIUM": [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100],
      "HIGH": [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250]
    }
  }
}
```

`event_types` is optional — omitted if the game has no event types configured or none resolve to known math models. Multiplier arrays are returned in their natural order from the math model (no sorting).

## Data Flow

```
Aggregator (Game table)          Session Hash              Gateway (/wallet/authenticate)
+-----------------------+    +------------------------+    +-------------------------------+
| Game                  |    | SessionParams          |    | AuthenticateSessionQuery      |
|  event_types:         |--->|  event_types:          |--->|  1. Decrypt hash              |
|   ["FLUSH_EVENT"]     |    |   ["FLUSH_EVENT"]      |    |  2. For each event_type:      |
|                       |    |  currency, game_id,    |    |     resolve math model        |
|                       |    |  bet_limits, ...       |    |     extract multipliers       |
+-----------------------+    +------------------------+    |     per risk level            |
                                                          |  3. Return in response        |
                                                          +-------------------------------+
```

## Changes by Service

### 1. Aggregator — `service-game-aggregator`

- **Prisma schema** (`libs/prisma/client-aggregator/schema.prisma`): Add `event_types String[]` to `Game` model.
- **Game entity** (`apps/service-game-aggregator/src/game/domain/entities/game.entity.ts`): Add `eventTypes: string[]` property.
- **Game mapper**: Map `event_types` DB field to/from entity.
- **Session hash creation**: When building the encrypted session hash for a game session, include `event_types` from the `Game` entity.
- **Migration**: Add migration for `event_types` column. Backfill existing games with appropriate event types (e.g., Royal Flush games get `["FLUSH_EVENT"]`, Plinko games get `["PLINKO_DROP"]`).

### 2. Gateway — `service-game-gateway`

- **`SessionParams`** (in `@wtfstudios/common`): Add `event_types?: string[]` field.
- **`AbstractMathModel`** (`apps/service-game-gateway/src/game-round/infrastructure/services/abstract-math-model.ts`): Add public method `getMultipliersByRiskLevel(): Record<string, number[]>` that iterates `modelData` and returns the `multiplier` values array for each risk level. This reads the static model data directly — it does not require `validate()` or random numbers.
- **`MathModelRegistryService`** (`apps/service-game-gateway/src/game-round/infrastructure/services/math-model-registry.service.ts`): Add method `getMultipliers(eventType: string): Record<string, number[]> | null` that resolves the math model for the event type and calls `getMultipliersByRiskLevel()`. Returns `null` for unknown event types.
- **`AuthenticateSessionQueryOutput`** (`apps/service-game-gateway/src/wallet/application/queries/authenticate-session.query.ts`): Add optional `event_types?: Record<string, Record<string, number[]>>` property.
- **`AuthenticateSessionQuery`**: After decrypting the hash, iterate `event_types` from session params, call `MathModelRegistryService.getMultipliers()` for each, and include non-empty results in the response.

### 3. Common — `@wtfstudios/common`

- **`SessionParams` interface**: Add `event_types?: string[]`.

## Error Handling

- If an `event_type` from the hash doesn't match any registered math model: skip it silently (do not fail auth).
- If `event_types` is empty or missing in the hash: omit `event_types` from the response entirely.
- No new error codes needed.

## Testing

- **Unit tests** — `AuthenticateSessionQuery`: test with event types present, missing, empty array, and with unknown event types mixed in.
- **Unit tests** — `AbstractMathModel.getMultipliersByRiskLevel()`: verify correct extraction of multiplier values per risk level.
- **Unit tests** — `MathModelRegistryService.getMultipliers()`: verify delegation to the correct model and null return for unknown types.
- **E2E tests**: Update wallet authenticate e2e spec to verify `event_types` field in response when the session hash includes event types.

## Out of Scope

- Admin API for CRUD of multiplier tables (multipliers remain hardcoded in math model services).
- Client-side (frontend) consumption of the new field.
- Changes to the bet/settle flow — `event_type` is still sent explicitly by the client in bet requests.
