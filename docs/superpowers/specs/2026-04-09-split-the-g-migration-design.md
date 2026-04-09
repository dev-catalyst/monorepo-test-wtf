# split-the-g Migration to Modern Monorepo

**Date:** 2026-04-09
**Status:** Approved
**Approach:** Big Bang Migration (Approach A)

## Overview

Migrate the legacy `split-the-g` game from a standalone repo into the Nx monorepo as `games/web-game-split-the-g`. Full rewrite: Phaser 3 → PixiJS, iframe postMessage → GameClient REST API, singleton GameStore → Zustand, math model → service-game-gateway.

All gameplay mechanics are preserved 1:1 (6 scenes, device tilt/shake, beer pour physics, difficulty modes).

## Source Analysis

**Legacy repo:** `/Users/serhiihordiichuk/Work/localhost/fanplay/split-the-g`
- ~7,200 LoC TypeScript, 55 files
- Phaser 3.88.2, React 19, Next.js 15
- No shared libs, no tests
- iframe postMessage communication with parent app
- Singleton Map-based GameStore
- Monolithic BeerTiltScene (2,798 LoC, 350+ properties)
- Certified paytable RTP 94%

**Target pattern:** follows `web-game-royal-flush` / `web-game-ladyboy` conventions.

## Project Structure

```
games/web-game-split-the-g/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Server component → GameWrapper
│   │   └── layout.tsx
│   ├── components/
│   │   ├── GameWrapper.tsx       # Client component, loads assets, mounts GameProvider
│   │   ├── StgRoundManager.tsx   # Non-rendering orchestrator (store <-> GameClient)
│   │   ├── StgGame.tsx           # Main PixiJS canvas mount + scene manager
│   │   └── game-controls/        # Bet amount, difficulty selection UI
│   ├── scenes/
│   │   ├── SplashScene.ts        # Intro video/animation, asset preloading
│   │   ├── BeerPourScene.ts      # Bet slider, difficulty preview, pour animation
│   │   ├── BeerTiltScene.ts      # Device tilt/shake input, pour physics, foam
│   │   ├── DrunkModeScene.ts     # Wobble/blur difficulty variant
│   │   ├── ParalyticDrunkModeScene.ts  # Extreme difficulty variant
│   │   └── ResultScene.ts        # Payout display, win animation
│   ├── lib/
│   │   ├── constants.ts          # Colors, thresholds, tilt config, animation durations
│   │   ├── assetLoader.ts        # Centralized PixiJS Assets.load()
│   │   ├── types.ts              # Game-specific types
│   │   └── sceneManager.ts       # Scene transition state machine
│   ├── store/
│   │   └── useStgStore.ts        # Zustand store with round lifecycle
│   └── public/assets/            # Ported sprites, videos, fonts, sounds
├── tsconfig.json                 # Extends ../../tsconfig.base.json
├── next.config.js                # withNx
├── package.json                  # @wtfstudios/game-ui, game-client, next, pixi.js, zustand
└── project.json                  # Nx project metadata
```

## State Management

Zustand store (`useStgStore.ts`) following established game patterns.

### Round Interface

```typescript
interface Round {
  roundId: string;
  betAmount: number;
  difficulty: Difficulty; // NORMAL | DRUNK | PARALYTIC_DRUNK
  outcome: number | null;
  multiplier: number | null;
  winAmount: number | null;
  status: 'pending' | 'active' | 'completed';
}
```

### Store Actions

- `addRound(roundId, betAmount, difficulty)` — create pending round
- `startRound(roundId, multiplier, outcome)` — mark active with server result
- `completeRound(roundId, winAmount)` — mark completed after animation
- `removeRound(roundId)` — cleanup after display
- `startAutoplay(plays, bet, difficulty)` / `stopAutoplay()` / `decrementAutoplay()`
- `setBalance(balance)` / `setBetAmount(amount)` / `setDifficulty(difficulty)`

### Selectors (memoized)

- `pendingRounds` — rounds awaiting server response
- `activeRounds` — rounds with results, animating
- `completedRounds` — animation done, awaiting settlement

## Communication Layer

### Removed

- All `window.parent.postMessage()` send/receive logic
- `GAME_EVENT`, `REQ_GAME_TYPE`, `GAME_RESULT` message types
- `crypto-js` result encryption (`RESULT_ENCRYPTION_KEY`)
- iframe bridge architecture

### Added

**GameProvider** (from `@wtfstudios/game-ui`):
- Wraps app in `<GameProvider url={gameGatewayUrl}>`
- Extracts session hash from URL query param
- Provides `useGameClient()` hook and `useGameStore()` for shared state (currency, balance, betLimits)

**GameClient** (from `@wtfstudios/game-client`):
- `authenticate()` — session setup via `/wallet/authenticate`
- `placeBet({ amount, difficulty })` — start round via `/wallet/play`
- `trackEvent({ round_id, event_type: 'STG_EVENT', data: { difficulty } })` — get outcome/multiplier from gateway via `/wallet/event`
- `endRound({ round_id })` — settle balance via `/wallet/end-round`
- `getBalance()` — fetch current balance

**StgRoundManager** — non-rendering React component:
- Watches Zustand store for pending/completed rounds
- Pending rounds → calls `trackEvent()` → receives multiplier/outcome → `startRound()`
- Completed rounds → calls `endRound()` → updates balance → `removeRound()` after display timeout
- Same pattern as `FlushRoundManager` and `LadyboyRoundManager`

## Backend Integration

### service-game-gateway

- New game handler for split-the-g
- Math model migrated from legacy `stg-math-model.ts`
- Paytable with RTP 94% (certified values preserved exactly)
- Handles `STG_EVENT` event type
- Returns `{ multiplier, outcome, difficulty_level }` in `round_results`

### service-game-aggregator

- Register split-the-g game in game config
- DB migration: insert game entry (same pattern as Ladyboy migration `migrations/..._add_game_ladyboy/migration.sql`)

### Database

- New migration adding split-the-g game record with:
  - Game ID (UUID)
  - Game slug: `split-the-g`
  - Paytable reference
  - RTP: 94%

## Rendering: Phaser → PixiJS

### Scene Mapping

| Phaser Scene | PixiJS Implementation | Key Mechanics |
|---|---|---|
| SplashScreen | `SplashScene` (Container) | Intro MP4 video, asset preloading progress, start trigger |
| BeerPourScene | `BeerPourScene` (Container) | Bet amount slider, difficulty preview animation, pour fill preview |
| BeerTiltScene | `BeerTiltScene` (Container) | DeviceOrientation/DeviceMotion events, pour physics simulation, foam sprite animation, ripple filter |
| DrunkModeScene | `DrunkModeScene` (Container) | Same as BeerTiltScene + wobble/blur post-processing effects |
| ParalyticDrunkModeScene | `ParalyticDrunkModeScene` (Container) | Extreme wobble/blur + inverted/distorted controls |
| ResultScene | `ResultScene` (Container) | Win amount display, multiplier animation, continue/replay trigger |

### Scene Manager

`sceneManager.ts` — state machine managing transitions:

```
splash → pour → tilt|drunk|paralytic (based on difficulty) → result → pour (loop)
```

- Each scene is a PixiJS `Container` added/removed from the stage
- Transitions handle cleanup (remove event listeners, destroy children)
- Scene manager tracks current scene, handles enter/exit lifecycle

### Key Porting Details

**BeerRipplePipeline** (Phaser custom post-processing):
- Port to PixiJS `DisplacementFilter` or custom GLSL fragment shader
- Applied to foam/liquid surface during pour

**Device Input:**
- `DeviceOrientationEvent` for tilt (beta/gamma axes)
- `DeviceMotionEvent` for shake detection (acceleration threshold)
- Same browser APIs, rewired to PixiJS scene objects instead of Phaser sprites
- iOS permission prompt for motion access (`DeviceOrientationEvent.requestPermission()`)

**Sprite Atlases:**
- Foam animation: `foam.json` + `foam-sm.png` / `foam-L.png`
- Loaded via PixiJS `Assets.load()` with spritesheet parser
- Same JSON atlas format compatible with PixiJS

**Responsive Scaling:**
- Base resolution 400x700px (mobile-first)
- Scale factor 0.35-1.0 based on viewport
- PixiJS `Application.renderer.resize()` + container scaling
- DPR handling via `resolution` option

### Constants Extraction

All magic numbers from legacy BeerTiltScene extracted to `constants.ts`:
- Tilt thresholds and sensitivity
- Animation durations (pour time 10-60s, foam intervals)
- Visual factors (zoom levels, safety margins)
- Score calculation parameters
- Color palette

## Assets

All assets ported from legacy `/public/assets/`:
- **Sprites:** PNG atlases + JSON (foam animation frames)
- **Videos:** MP4 splash background
- **Fonts:** ClashDisplay OTF family (Regular/Medium/Semibold/Bold)
- **SVGs:** UI icons (settings, sound, info, navigation)

Loaded via centralized `assetLoader.ts` using PixiJS `Assets` API (replaces scattered Phaser `scene.load.*` calls).

## Testing

### E2E Tests

New project: `games/web-game-split-the-g-e2e/`
- Jest-based (matching existing e2e pattern, NOT Playwright)
- Round lifecycle: bet → play → result → balance update
- Difficulty modes produce correct scene routing
- Session authentication flow

### Unit Tests

- `useStgStore.ts` — round lifecycle actions and selectors
- `sceneManager.ts` — state machine transitions
- `constants.ts` — configuration validation

## Out of Scope

- Asset optimization (PNG → WebP/AVIF compression)
- New gameplay features or mechanics changes
- Mobile app (Capacitor) wrapper
- Analytics/logging integration beyond existing patterns
- Performance profiling of PixiJS rendering