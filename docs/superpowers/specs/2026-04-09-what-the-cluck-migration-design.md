# what-the-cluck Migration to Modern Monorepo

**Date:** 2026-04-09
**Status:** Approved
**Approach:** Big Bang Migration (same as split-the-g)

## Overview

Migrate the legacy `what-the-cluck-phaser` game from a standalone repo into the Nx monorepo as `games/web-game-what-the-cluck`. Full rewrite: Phaser 3 → PixiJS, iframe postMessage → GameClient REST API, custom stores → Zustand, preserve TensorFlow.js ML/audio pipeline.

All gameplay mechanics preserved 1:1 (6 scenes, ML-driven race, animal selection, bonus cards).

## Source Analysis

**Legacy repo:** `/Users/serhiihordiichuk/Work/localhost/fanplay/what-the-cluck-phaser`
- ~16,350 LoC TypeScript, 243 files
- Phaser 3.88.2, React 19, Next.js 15.2.6
- TensorFlow.js 4.22 for speech-to-animal ML classification
- 5 custom in-memory stores (non-reactive, manual getter/setter)
- iframe postMessage communication with parent app
- No shared libs, minimal tests (4 audio/worker test files only)
- Prizes fully server-determined (no client-side math/paytable)

**Target pattern:** follows `web-game-royal-flush` / `web-game-ladyboy` conventions.

## Game Mechanics

1. Player selects animal (8 types: chicken, duck, pig, cow, sheep, cat, dog, horse)
2. Sets bet amount via slider
3. Warm-up phase: player makes animal sound for ~10s; TensorFlow.js ML model calibrates
4. Countdown 3-2-1
5. Race: 3-5 bot opponents on track; player speed driven by continuous audio input (ML confidence score)
6. Race ends when first racer crosses finish line
7. Results: podium + leaderboard; prize determined by server
8. Bonus features: Jackpot card reveal, Win/Lose card bonuses

## Project Structure

```
games/web-game-what-the-cluck/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Server component → GameWrapper
│   │   └── layout.tsx
│   ├── components/
│   │   ├── GameWrapper.tsx       # Client component, loads assets, mounts GameProvider
│   │   ├── WtcRoundManager.tsx   # Non-rendering orchestrator (store <-> GameClient)
│   │   ├── WtcGame.tsx           # Main PixiJS canvas mount + scene manager
│   │   └── game-controls/        # Bet amount, animal selection UI
│   ├── scenes/
│   │   ├── SplashScene.ts        # Loading UI, asset preloader
│   │   ├── SelectAnimalScene.ts  # Animal selection + bet amount
│   │   ├── RaceScene.ts          # Main gameplay: race track, animations, ML-driven speed
│   │   ├── ResultScene.ts        # Leaderboard + winner display
│   │   ├── WinLoseCardScene.ts   # Bonus card reveal animations
│   │   └── JackpotCardScene.ts   # Jackpot bonus reveal
│   ├── lib/
│   │   ├── constants.ts          # Animal types, race params, animation durations, difficulty configs
│   │   ├── assetLoader.ts        # Centralized PixiJS Assets.load()
│   │   ├── types.ts              # Game-specific types
│   │   └── sceneManager.ts       # Scene transition state machine
│   ├── ml/                       # TensorFlow.js ML pipeline (preserved from legacy)
│   │   ├── ModelManager.ts       # TensorFlow inference wrapper
│   │   ├── AudioManager.ts       # Mic capture + AudioWorklet resampling to 16kHz
│   │   └── inference.ts          # Confidence → speed mapping
│   ├── race/                     # Race logic (extracted from legacy RaceScene)
│   │   ├── bot-speed-controller.ts  # 4 difficulty modes + guaranteed position mechanics
│   │   ├── race-engine.ts        # Race state machine, position tracking
│   │   └── player-controller.ts  # ML confidence → player racer speed
│   ├── store/
│   │   └── useWtcStore.ts        # Zustand store with round lifecycle
│   └── public/assets/            # Ported sprites, animations
├── tsconfig.json
├── next.config.js                # withNx
├── package.json
└── project.json
```

## State Management

Zustand store (`useWtcStore.ts`) replacing 5 legacy custom stores (`app`, `game`, `race`, `elements`, `parameters`).

### Round Interface

```typescript
interface Round {
  roundId: string;
  betAmount: number;
  selectedAnimal: AnimalType;
  positions: Record<AnimalType, number> | null; // race results
  multiplier: number | null;
  winAmount: number | null;
  status: 'pending' | 'warmup' | 'racing' | 'completed';
}

type AnimalType = 'chicken' | 'duck' | 'pig' | 'cow' | 'sheep' | 'cat' | 'dog' | 'horse';
```

### Store Actions

- `addRound(roundId, betAmount, selectedAnimal)` — create pending round
- `startWarmup(roundId)` — ML calibration phase
- `startRace(roundId)` — race begins
- `completeRound(roundId, positions, winAmount)` — race finished, results in
- `removeRound(roundId)` — cleanup
- `setBalance(balance)` / `setBetAmount(amount)` / `setSelectedAnimal(animal)`
- `setMlConfidence(confidence)` — real-time ML confidence score during race
- `setBotPositions(positions)` — real-time bot positions during race

### Selectors (memoized)

- `pendingRounds`, `activeRounds`, `completedRounds`
- `currentRace` — the active race state for rendering

## Communication Layer

### Removed

- All `window.parent.postMessage()` send/receive logic
- `REQ_GAME_TYPE`, `SELECT_ANIMAL`, `GAME_START`, `GAME_AMOUNT`, `GAME_RESULT` message types
- `GAME_EVENT`, `GAME_PRIZE`, `GAME_JACKPOT`, `RESET_GAME`, `INFINITE_WTC_RACE` inbound messages
- XOR encryption of results (`encryptGameResult`)
- iframe bridge architecture
- 34 `window.*` global debug assignments

### Added

**GameProvider** (from `@wtfstudios/game-ui`):
- Wraps app in `<GameProvider url={gameGatewayUrl}>`
- Session hash from URL query param

**GameClient** (from `@wtfstudios/game-client`):
- `authenticate()` — session setup
- `placeBet({ amount, selectedAnimal })` — start round
- `trackEvent({ round_id, event_type: 'WTC_EVENT', data: { selectedAnimal, positions } })` — send race result, get multiplier/prize
- `endRound({ round_id })` — settle balance

**WtcRoundManager** — non-rendering orchestrator following FlushRoundManager pattern.

## Backend Integration

### service-game-gateway

- New game handler for what-the-cluck
- Handle `WTC_EVENT` event type
- Receive race positions, determine prize/multiplier server-side
- Return `{ multiplier, winAmount }` in `round_results`

### service-game-aggregator

- Register what-the-cluck game in game config
- DB migration: insert game entry (same pattern as Ladyboy/split-the-g)

## Rendering: Phaser → PixiJS

### Scene Mapping

| Phaser Scene | PixiJS Implementation | Key Mechanics |
|---|---|---|
| SplashScreen | `SplashScene` (Container) | Asset preloading progress, loading UI |
| SelectAnimalScene | `SelectAnimalScene` (Container) | 8 animal cards, bet slider, UI chrome |
| RaceScene | `RaceScene` (Container) | Race track, animal sprite animations, ML-driven player speed, bot AI, finish line detection |
| ResultScene | `ResultScene` (Container) | Podium, leaderboard, winner animations |
| WinLoseCardScene | `WinLoseCardScene` (Container) | Card flip/reveal animations |
| JackpotCardScene | `JackpotCardScene` (Container) | Jackpot card reveal animations |

### Scene Manager

`sceneManager.ts` — state machine:

```
splash → selectAnimal → race (warmup → countdown → racing → finish) → result → winLoseCard|jackpotCard → selectAnimal (loop)
```

### Key Porting Details

**Race Track Rendering:**
- Bot and player racer sprites moving along track (Phaser tweens → PixiJS ticker-based animation)
- Position tracking per animal across track width
- Finish line detection based on X coordinate

**Animal Sprite Animations:**
- Frame-based sprite sheets → PixiJS AnimatedSprite
- 8 animal types, each with run/idle animations

**UI Chrome (currently Phaser-native):**
- Bet slider, animal selection cards, countdown overlay → extract to React components or PixiJS UI containers
- Progress bars, score displays

## ML/Audio Pipeline (Preserved)

The TensorFlow.js audio classification pipeline is **kept as-is** — it's framework-agnostic (Web APIs + TF.js, no Phaser dependency).

- `ModelManager` — loads TFLite model, runs inference
- `AudioManager` — mic capture via `getUserMedia`, AudioWorklet resampling to 16kHz
- `inference.ts` — maps ML confidence score to player speed

**Changes needed:**
- Move from `/shared/processing/` to `/src/ml/`
- Adjust model loading path (baseUrl → monorepo public path or CDN)
- Wire ML confidence output to Zustand store instead of custom store

## Assets

All assets ported from legacy `/public/assets/game/`:
- **Sprites:** PNG animal sprites (8 animals), UI buttons, track elements
- **Animations:** Frame-based sprite sheets (run/idle per animal)
- **No audio files** in repo (ML model binary served from external baseUrl)

Loaded via centralized `assetLoader.ts` using PixiJS `Assets` API.

## Testing

### E2E Tests
- `games/web-game-what-the-cluck-e2e/` (Jest)
- Round lifecycle: select animal → bet → race → result → balance update
- Session authentication flow

### Unit Tests
- `useWtcStore.ts` — round lifecycle, animal selection, race state
- `sceneManager.ts` — scene transitions
- `race-engine.ts` — position tracking, finish detection
- `bot-speed-controller.ts` — difficulty modes
- Preserve existing audio/worker tests (4 files)

## Out of Scope

- ML model retraining or changes
- New animal types or gameplay features
- Asset optimization (PNG → WebP)
- Three.js removal (unused dependency, clean up only)