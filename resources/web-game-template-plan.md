# Web Game Template Usage Plan

> **Reference Design**: [Royal Flush - Figma](https://www.figma.com/design/JMvbA8S4VDdtjHqDgYXBZa/WTF-Studios?node-id=25737-12149)
>
> **Template Location**: `apps/web-game-template`

---

## Table of Contents

1. [Template Architecture Overview](#template-architecture-overview)
2. [Current Capabilities](#current-capabilities)
3. [Identified Gaps](#identified-gaps)
4. [Royal Flush Game Analysis](#royal-flush-game-analysis)
5. [Architecture: Library vs Game Separation](#architecture-library-vs-game-separation)
6. [Library Structure: libs/game-ui](#library-structure-libsgame-ui)
7. [Game App Structure (Thin Layer)](#game-app-structure-thin-layer)
8. [Theme Configuration](#theme-configuration)
9. [Migration Plan: Template → Library](#migration-plan-template--library)
10. [Benefits of This Architecture](#benefits-of-this-architecture)
11. [What Goes Where?](#what-goes-where)
12. [Implementation Roadmap](#implementation-roadmap-updated)
13. [Single vs Multi-Round Games](#single-vs-multi-round-games)

---

## Template Architecture Overview

### Directory Structure

```
apps/web-game-template/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── api/hello/               # API routes
│   │   ├── layout.tsx               # Root layout
│   │   ├── page.tsx                 # Main page (server component)
│   │   └── global.css               # Global styles
│   ├── components/
│   │   ├── GameWrapper.tsx          # Main orchestrator (client)
│   │   ├── rounds/                  # Multi-round display system
│   │   │   ├── MultiRoundLayout.tsx # Layout orchestration with presets
│   │   │   ├── RoundCard.tsx        # Round display component
│   │   │   └── index.ts
│   │   └── views/                   # Round state views
│   │       ├── LoadingView.tsx      # Initial loading state
│   │       ├── ReadyView.tsx        # Bet placement state
│   │       ├── PlayingView.tsx      # Active game state
│   │       ├── AwaitingResultsView.tsx  # Processing state
│   │       ├── ResultsView.tsx      # Results display state
│   │       └── index.ts
│   ├── hooks/
│   │   └── useInitializeGameStore.ts  # Store initialization
│   └── store/
│       ├── useGameStore.ts          # Zustand store (state management)
│       └── types/
│           └── round.types.ts       # Type definitions & state mappers
├── public/                           # Static assets
├── package.json                      # Dependencies
├── tsconfig.json                     # TypeScript config with path aliases
├── next.config.js                    # Next.js configuration
├── tailwind.config.js                # Tailwind CSS config
└── postcss.config.js                 # PostCSS config
```

### Architecture Pattern

**Server-Client Separation**:
- **Server Component (`page.tsx`)**: Handles authentication, initial data fetch
- **Client Components**: Orchestrate game flow, manage state, render UI

### Round Lifecycle (State Machine)

```
NO_ROUND (Ready to bet)
    ↓
ROUND_ACTIVE (Bet placed, game running)
    ↓
AWAITING_RESULTS (Waiting for server confirmation)
    ↓
ROUND_COMPLETE (Results shown)
    ↓
[Dismiss] → NO_ROUND
```

### Technology Stack

| Technology | Purpose |
|------------|---------|
| Next.js 16 | React framework with App Router |
| React 19 | UI library |
| Zustand | Lightweight state management |
| Tailwind CSS 3 | Utility-first styling |
| TypeScript | Type safety |
| @wtfstudios/game-client | RGS communication SDK |

---

## Current Capabilities

| Layer | Implementation | Status |
|-------|---------------|--------|
| **State Management** | Zustand store with round lifecycle | ✅ Ready |
| **Round Lifecycle** | NO_ROUND → ACTIVE → AWAITING → COMPLETE | ✅ Ready |
| **Multi-Round Support** | Configurable layout presets | ✅ Ready |
| **RGS Integration** | GameClient SDK with auth/bet/end/balance | ✅ Ready |
| **Bet Placement** | Reusable `<Bet />` component | ✅ Ready |
| **Balance Display** | Reusable `<Balance />` with polling | ✅ Ready |
| **Session Recovery** | Auto-restore on page refresh | ✅ Ready |
| **Layout Presets** | singleColumn, activeAndCompleted, fullPipeline | ✅ Ready |

### GameClient SDK Methods

```typescript
client.authenticate()      // Validates session hash
client.placeBet(amount)    // Initiates new round
client.endRound(roundId)   // Completes round
client.getBalance()        // Fetches current balance
client.trackEvent(type)    // Tracks game events (e.g., SPIN_START)
```

### Available Layout Presets

| Preset | Description | Use Case |
|--------|-------------|----------|
| `singleColumn` | All rounds in one column | Single-round games (slots, swirl) |
| `activeAndCompleted` | Active + Completed split | Multi-round with history |
| `fullPipeline` | In Progress → Processing → Completed | Complex multi-round games |

---

## Identified Gaps

Based on the Royal Flush Figma design and general casino game requirements:

| Gap | Description | Priority |
|-----|-------------|----------|
| **1. Game Content Layer** | `PlayingView` is just a placeholder with "Game content goes here" | 🔴 Critical |
| **2. Animation System** | No framework for game animations (swirl, reels, particles) | 🔴 Critical |
| **3. Sound System** | No audio integration for game effects | 🟡 High |
| **4. Theming/Branding** | No customization layer for colors/fonts/assets | 🟡 High |
| **5. Bonus Rounds** | No support for bonus game states | 🟡 High |
| **6. Rich Results** | Basic win display, needs animated celebrations | 🟡 High |
| **7. Event Types** | Only 'SPIN_START' supported in GameClient | 🟢 Medium |
| **8. Loading States** | Basic spinner, needs branded loading screens | 🟢 Medium |
| **9. Error Handling** | Console logging only, no user-facing errors | 🟢 Medium |

---

## Royal Flush Game Analysis

### Design Overview (from Figma)

The Royal Flush game features:

- **Game Type**: Vortex/flush mechanic with **multi-bet support**
- **Core Element**: Dark circle (vortex) in the center of the screen
- **Color Scheme**: Purple/green/blue with neon accents
- **Branding**: "Royal Flush" logo with stylized typography

### Core Game Mechanics

#### Gameplay Flow

```
┌──────────────────────────────────────────────────────────────────┐
│                        GAME SCREEN                               │
│                                                                  │
│                    ┌───────────────┐                             │
│                    │  MULTIPLIER   │  ← Random multiplier        │
│                    │    x2.5       │    animating (suspense)     │
│                    └───────────────┘                             │
│                                                                  │
│           [Object 1]                                             │
│                 ↓                                                │
│              [Object 2]     ← Multiple objects dropping          │
│                    ↓          sequentially                       │
│                                                                  │
│              ┌─────────┐                                         │
│              │  DARK   │  ← Vortex/target zone                   │
│              │ CIRCLE  │                                         │
│              └─────────┘                                         │
│                                                                  │
│    [Balance: 100]              [PLAY BUTTON]   [Bet: 10]         │
└──────────────────────────────────────────────────────────────────┘
```

#### Step-by-Step Flow

1. **Bet Placement**: Player selects bet amount and clicks PLAY button
2. **Object Spawn**: A flushable object appears at the top/edge of screen
3. **Flush Animation**: Object travels toward the dark circle (vortex) in center
4. **Multiplier Suspense**: While object is falling, a random multiplier animates in the center (creates anticipation)
5. **Multi-Bet**: Player can place additional bets while objects are still falling - each bet creates a new object
6. **Sequential Drop**: Multiple objects drop one after another (not simultaneously)
7. **Result Reveal**: When object enters the dark circle, the actual multiplier from RGS API is displayed
8. **Win Calculation**: `winAmount = betAmount × multiplier` (determined by RGS math model)

#### Key Characteristics

| Characteristic | Description |
|----------------|-------------|
| **Game Type** | Multi-round (multiple simultaneous bets) |
| **Object Animation** | Sequential dropping toward center vortex |
| **Multiplier Display** | Random animation during fall, real value on impact |
| **Bet Timing** | Can bet anytime, even with objects in flight |
| **Result Source** | RGS API provides actual multiplier |
| **Visual Focus** | Central vortex with falling objects |

### Game States

| State | Description | UI Elements |
|-------|-------------|-------------|
| **Idle** | No active rounds, ready to play | Play button enabled, bet selector visible |
| **Object Falling** | One or more objects dropping | Animated objects, random multiplier display |
| **Result Reveal** | Object reached vortex | Actual multiplier shown, win amount displayed |
| **Multi-Active** | Multiple objects in flight | Stacked objects, multiple pending results |
| **Bonus Trigger** | Special bonus activated | "WEEE BONUS", "YURSTLINE" overlay |

### Template Fit Analysis

**This is a MULTI-ROUND game** that fits well with the template's existing architecture:

| Template Feature | Royal Flush Usage |
|------------------|-------------------|
| Multi-round store | ✅ Perfect - track multiple falling objects |
| `ROUND_ACTIVE` state | Object is falling |
| `AWAITING_RESULTS` state | Object approaching vortex |
| `ROUND_COMPLETE` state | Multiplier revealed |
| `activeAndCompleted` layout | Show falling objects + completed results |

### UI Components

- **Play Button**: Center/bottom - triggers new flush
- **Bet Selector**: Bottom controls - amount picker (green theme)
- **Balance Display**: Shows current balance
- **Vortex/Dark Circle**: Central target zone
- **Falling Objects**: Animated items dropping toward vortex
- **Multiplier Display**: Center - shows random animation, then real result
- **Results History**: Completed rounds with multipliers/wins
- **Bonus Overlays**: Special bonus screens ("WEEE BONUS", "YURSTLINE")

### Required Assets

- Royal Flush logo (multiple variants)
- Flushable object sprites/models
- Dark circle/vortex graphics (possibly animated)
- Background textures
- UI button sprites (Play, bet amounts)
- Multiplier display animations
- Bonus screen graphics
- Sound effects:
  - Flush/drop sound
  - Object falling whoosh
  - Multiplier tick/randomize
  - Result reveal
  - Win celebration
  - Bonus trigger

### RGS API Integration

The game requires the following from the RGS:

```typescript
// On bet placement (Play button click)
const response = await client.placeBet({ amount: betAmount });
// Returns: { round_id, balance, transaction_id }

// On object reaching vortex (or via trackEvent)
const result = await client.endRound({ round_id: roundId });
// Returns: { win_amount, balance, multiplier? }
// The multiplier determines the win: win_amount = bet × multiplier
```

**Note**: The RGS math model determines the actual multiplier. The random multiplier animation shown during the fall is purely visual suspense - the real outcome is pre-determined when the bet is placed or revealed when `endRound` is called.

---

## Architecture: Library vs Game Separation

### Design Principle

**Fix once, apply everywhere**: All shared code lives in `libs/game-ui`. Game apps only contain game-specific implementations. When you fix a bug or add a feature to the library, all games benefit automatically.

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           SHARED LIBRARY                                 │
│                          libs/game-ui                                    │
│  ┌─────────────┐  ┌─────────────┐  ┌────────────────┐  ┌──────────────┐  │
│  │   Store     │  │  Components │  │    Hooks       │  │   Theme      │  │
│  │ useGameStore│  │ GameWrapper │  │ useInitialize  │  │ ThemeProvider│  │
│  │ round.types │  │ MultiRound  │  │ useBalancePoll │  │ useTheme     │  │
│  └─────────────┘  │ RoundCard   │  └────────────────┘  └──────────────┘  │
│                   │ Views/*     │                                        │
│                   └─────────────┘                                        │
└──────────────────────────────────────────────────────────────────────────┘
                              │
                              │ import from '@wtfstudios/game-ui'
                              ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                          GAME APPS (Thin Layer)                           │
│  ┌───────────────────────┐  ┌─────────────────────┐  ┌─────────────────┐  │
│  │  web-game-royal-flush │  │  web-game-slots     │  │ web-game-plinko │  │
│  │  - FlushCanvas.tsx    │  │  - ReelCanvas.tsx   │  │ - PlinkoBoard   │  │
│  │  - theme.ts           │  │  - theme.ts         │  │ - theme.ts      │  │
│  │  - assets/            │  │  - assets/          │  │ - assets/       │  │
│  │  - page.tsx           │  │  - page.tsx         │  │ - page.tsx      │  │
│  └───────────────────────┘  └─────────────────────┘  └─────────────────┘  │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## Library Structure: `libs/game-ui`

### Complete Directory Structure

```
libs/game-ui/
├── src/
│   ├── index.ts                    # Public API exports
│   │
│   ├── store/                      # State Management (from template)
│   │   ├── index.ts
│   │   ├── useGameStore.ts         # Zustand store
│   │   ├── createGameStore.ts      # Factory for custom stores
│   │   └── types/
│   │       ├── index.ts
│   │       ├── round.types.ts      # Round states & interfaces
│   │       ├── game.types.ts       # Game-specific data types
│   │       └── bonus.types.ts      # Bonus round types
│   │
│   ├── components/                 # Shared Components
│   │   ├── index.ts
│   │   ├── GameWrapper/
│   │   │   ├── index.ts
│   │   │   ├── GameWrapper.tsx     # Main orchestrator
│   │   │   ├── GameHeader.tsx      # Balance + title
│   │   │   └── NewRoundPanel.tsx   # Bet placement panel
│   │   ├── rounds/
│   │   │   ├── index.ts
│   │   │   ├── MultiRoundLayout.tsx
│   │   │   ├── RoundCard.tsx
│   │   │   └── presets.ts          # Layout presets
│   │   ├── views/
│   │   │   ├── index.ts
│   │   │   ├── LoadingView.tsx
│   │   │   ├── ReadyView.tsx
│   │   │   ├── PlayingView.tsx     # Accepts renderGame prop
│   │   │   ├── AwaitingResultsView.tsx
│   │   │   └── ResultsView.tsx
│   │   └── ui/                     # Reusable UI primitives
│   │       ├── index.ts
│   │       ├── AnimatedNumber.tsx  # Counting animation
│   │       ├── MultiplierDisplay.tsx
│   │       ├── WinCelebration.tsx
│   │       ├── BonusOverlay.tsx
│   │       ├── GameOverlay.tsx
│   │       └── ParticleEffect.tsx
│   │
│   ├── hooks/                      # Shared Hooks
│   │   ├── index.ts
│   │   ├── useInitializeGameStore.ts
│   │   ├── useGameClient.ts        # GameClient wrapper hook
│   │   ├── useRoundLifecycle.ts    # Round state management
│   │   ├── useSounds.ts            # Audio management
│   │   └── useAnimationFrame.ts    # RAF helper
│   │
│   ├── theme/                      # Theming System
│   │   ├── index.ts
│   │   ├── ThemeProvider.tsx
│   │   ├── useTheme.ts
│   │   ├── types.ts                # Theme interface
│   │   └── defaults/
│   │       └── defaultTheme.ts
│   │
│   ├── animations/                 # Animation Utilities
│   │   ├── index.ts
│   │   ├── useSpring.ts
│   │   ├── useTween.ts
│   │   ├── easing.ts
│   │   └── CanvasRenderer.ts
│   │
│   └── utils/                      # Shared Utilities
│       ├── index.ts
│       ├── formatCurrency.ts
│       └── cn.ts                   # classnames helper
│
├── package.json
├── tsconfig.json
├── tsconfig.lib.json
└── README.md
```

### Public API (`libs/game-ui/src/index.ts`)

```typescript
// Store
export { useGameStore, createGameStore } from './store';
export type {
  GameState,
  GameRoundState,
  RoundViewState,
  BonusRoundState,
} from './store/types';

// Components
export { GameWrapper } from './components/GameWrapper';
export type { GameWrapperProps, GameContentProps } from './components/GameWrapper';

export { MultiRoundLayout, RoundCard, LAYOUT_PRESETS } from './components/rounds';
export type { LayoutConfig, RoundSlot } from './components/rounds';

export {
  LoadingView,
  ReadyView,
  PlayingView,
  AwaitingResultsView,
  ResultsView,
} from './components/views';

export {
  AnimatedNumber,
  MultiplierDisplay,
  WinCelebration,
  BonusOverlay,
  GameOverlay,
  ParticleEffect,
} from './components/ui';

// Hooks
export {
  useInitializeGameStore,
  useGameClient,
  useRoundLifecycle,
  useSounds,
  useAnimationFrame,
} from './hooks';

// Theme
export { ThemeProvider, useTheme } from './theme';
export type { GameTheme } from './theme/types';

// Animations
export { useSpring, useTween, easing } from './animations';

// Utils
export { formatCurrency, cn } from './utils';
```

---

## Game App Structure (Thin Layer)

### Example: `apps/web-game-royal-flush`

```
apps/web-game-royal-flush/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Next.js layout
│   │   ├── page.tsx                # Server component (auth)
│   │   └── global.css              # Game-specific styles only
│   │
│   ├── game/                       # Game-specific code ONLY
│   │   ├── index.ts
│   │   ├── FlushGame.tsx           # Main game component
│   │   ├── FlushCanvas.tsx         # Vortex animation
│   │   ├── FallingObject.tsx       # Dropping object component
│   │   ├── MultiplierRoulette.tsx  # Random multiplier animation
│   │   └── hooks/
│   │       ├── useFlushAnimation.ts
│   │       └── useObjectQueue.ts   # Manage multiple objects
│   │
│   ├── theme/
│   │   └── royalFlushTheme.ts      # Game-specific theme
│   │
│   └── assets/                     # Game-specific assets ONLY
│       ├── images/
│       │   ├── logo.png
│       │   ├── vortex.png
│       │   └── flush-object.png
│       └── sounds/
│           ├── flush.mp3
│           ├── drop.mp3
│           └── win.mp3
│
├── public/
│   └── assets/                     # Static assets
│
├── package.json                    # Minimal deps + @wtfstudios/game-ui
├── next.config.js
├── tailwind.config.js
└── tsconfig.json
```

### Required App Configuration

#### 1. Tailwind CSS Configuration

Game apps must include the `game-ui` library path in their Tailwind config to pick up component styles:

```javascript
// tailwind.config.js
module.exports = {
  content: [
    './{src,pages,components,app}/**/*.{ts,tsx,js,jsx,html}',
    // Include game-ui library components
    '../../libs/game-ui/src/**/*.{ts,tsx,js,jsx}',
    // Include game-client react components
    '../../libs/game-client/src/react/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

#### 2. ThemeProvider Setup

Wrap your app with ThemeProvider in a client component:

```tsx
// src/components/Providers.tsx
'use client';

import { ReactNode } from 'react';
import { ThemeProvider, defaultTheme } from '@wtfstudios/game-ui';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={defaultTheme}>
      {children}
    </ThemeProvider>
  );
}
```

```tsx
// src/app/layout.tsx
import './global.css';
import { Providers } from '@/components/Providers';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

### Game Page Implementation

```typescript
// apps/web-game-royal-flush/src/app/page.tsx (Server Component)
import { GameClient } from '@wtfstudios/game-client';
import { RoyalFlushClient } from './client';

export default async function RoyalFlushPage({
  searchParams,
}: {
  searchParams: { hash?: string };
}) {
  const hash = searchParams.hash || '';
  const gameClientURL = process.env.GAME_GATEWAY_URL || 'http://localhost:1380/gateway';

  // Server-side auth
  const client = new GameClient({ hash, url: gameClientURL });
  const authData = await client.authenticate();
  const balanceData = await client.getBalance();

  return (
    <RoyalFlushClient
      hash={hash}
      gameClientURL={gameClientURL}
      currency={authData.currency}
      sessionId={authData.session_id}
      latestRound={authData.latest_round}
      balance={balanceData.balance}
    />
  );
}
```

```typescript
// apps/web-game-royal-flush/src/app/client.tsx (Client Component)
'use client';

import {
  GameWrapper,
  ThemeProvider,
  LAYOUT_PRESETS,
  type GameContentProps,
} from '@wtfstudios/game-ui';
import { FlushGame } from '@/game';
import { royalFlushTheme } from '@/theme/royalFlushTheme';

interface RoyalFlushClientProps {
  hash: string;
  gameClientURL: string;
  currency: string;
  sessionId: string;
  latestRound?: LatestRound;
  balance: number;
}

export function RoyalFlushClient(props: RoyalFlushClientProps) {
  return (
    <ThemeProvider theme={royalFlushTheme}>
      <GameWrapper
        {...props}
        layout={LAYOUT_PRESETS.activeAndCompleted}
        renderGame={(gameProps: GameContentProps) => (
          <FlushGame {...gameProps} />
        )}
      />
    </ThemeProvider>
  );
}
```

```typescript
// apps/web-game-royal-flush/src/game/FlushGame.tsx
'use client';

import { useGameStore, type GameContentProps } from '@wtfstudios/game-ui';
import { FlushCanvas } from './FlushCanvas';
import { useFlushAnimation } from './hooks/useFlushAnimation';

export function FlushGame({ roundId, betAmount, onGameComplete }: GameContentProps) {
  const { getAllRounds } = useGameStore();
  const activeRounds = getAllRounds().filter(r => r.viewState === 'ROUND_ACTIVE');

  const { objects, handleObjectComplete } = useFlushAnimation({
    rounds: activeRounds,
    onComplete: onGameComplete,
  });

  return (
    <div className="flush-game">
      <FlushCanvas
        objects={objects}
        onObjectReachVortex={handleObjectComplete}
      />
    </div>
  );
}
```

---

## Theme Configuration

### Theme Interface (`libs/game-ui/src/theme/types.ts`)

```typescript
export interface GameTheme {
  name: string;

  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    textMuted: string;
    win: string;
    loss: string;
    multiplier: string;
  };

  fonts: {
    heading: string;
    body: string;
    mono: string;
  };

  assets: {
    logo: string;
    background?: string;
    loadingSpinner?: string;
  };

  sounds?: {
    betPlace?: string;
    win?: string;
    lose?: string;
    bonus?: string;
  };

  // Game-specific extensions
  custom?: Record<string, unknown>;
}
```

### Game-Specific Theme (`apps/web-game-royal-flush/src/theme/royalFlushTheme.ts`)

```typescript
import { GameTheme } from '@wtfstudios/game-ui';

export const royalFlushTheme: GameTheme = {
  name: 'royal-flush',

  colors: {
    primary: '#8B5CF6',      // Purple
    secondary: '#10B981',    // Green
    accent: '#3B82F6',       // Blue
    background: '#0F0F23',   // Dark
    surface: '#1A1A2E',
    text: '#FFFFFF',
    textMuted: '#9CA3AF',
    win: '#10B981',
    loss: '#EF4444',
    multiplier: '#FBBF24',   // Gold
  },

  fonts: {
    heading: '"Bangers", cursive',
    body: '"Inter", sans-serif',
    mono: '"JetBrains Mono", monospace',
  },

  assets: {
    logo: '/assets/images/logo.png',
    background: '/assets/images/background.jpg',
  },

  sounds: {
    betPlace: '/assets/sounds/flush.mp3',
    win: '/assets/sounds/win.mp3',
  },

  custom: {
    vortexColor: '#1E3A5F',
    objectGlow: '#8B5CF6',
  },
};
```

---

## Migration Plan: Template → Library

### Phase 1: Create `libs/game-ui`

| Step | Task | Source | Destination |
|------|------|--------|-------------|
| 1 | Generate Nx library | - | `libs/game-ui` |
| 2 | Move store | `apps/web-game-template/src/store/*` | `libs/game-ui/src/store/` |
| 3 | Move components | `apps/web-game-template/src/components/*` | `libs/game-ui/src/components/` |
| 4 | Move hooks | `apps/web-game-template/src/hooks/*` | `libs/game-ui/src/hooks/` |
| 5 | Create theme system | New | `libs/game-ui/src/theme/` |
| 6 | Create animations | New | `libs/game-ui/src/animations/` |
| 7 | Create UI primitives | New | `libs/game-ui/src/components/ui/` |
| 8 | Setup exports | - | `libs/game-ui/src/index.ts` |

### Phase 2: Refactor Template to Use Library

| Step | Task |
|------|------|
| 1 | Update `apps/web-game-template` to import from `@wtfstudios/game-ui` |
| 2 | Remove duplicated code from template |
| 3 | Template becomes a demo/reference app |

### Phase 3: Create Royal Flush Game

| Step | Task |
|------|------|
| 1 | Generate `apps/web-game-royal-flush` |
| 2 | Import shared code from `@wtfstudios/game-ui` |
| 3 | Implement game-specific `FlushGame` component |
| 4 | Create Royal Flush theme |
| 5 | Add game assets |

---

## Benefits of This Architecture

| Benefit | Description |
|---------|-------------|
| **Single Source of Truth** | Fix bugs in `libs/game-ui`, all games updated |
| **Consistent UX** | All games use same components, same behavior |
| **Fast Game Development** | New games only need game-specific code |
| **Easy Testing** | Test library once, trust it everywhere |
| **Clear Boundaries** | Library = shared, App = specific |
| **Version Control** | Can version library independently if needed |
| **Tree Shaking** | Games only bundle what they import |

---

## What Goes Where?

### In `libs/game-ui` (SHARED)

- ✅ State management (store, types)
- ✅ GameWrapper orchestration
- ✅ Round lifecycle components
- ✅ View components (Loading, Ready, Playing, Results)
- ✅ Layout presets and configuration
- ✅ Theme system
- ✅ Animation utilities
- ✅ Sound management hooks
- ✅ UI primitives (AnimatedNumber, MultiplierDisplay, etc.)
- ✅ Utility functions

### In Game Apps (SPECIFIC)

- ✅ Game canvas/visualization (FlushCanvas, ReelCanvas, PlinkoBoard)
- ✅ Game-specific animations
- ✅ Theme configuration (colors, fonts, assets)
- ✅ Game assets (images, sounds)
- ✅ Page components (server-side auth)
- ✅ Game-specific hooks (useFlushAnimation, useReelSpin)
- ✅ Custom game logic

---

## Implementation Roadmap (Updated)

### Phase 1: Library Creation

| Step | Task | Output |
|------|------|--------|
| 1.1 | Create `libs/game-ui` with Nx | Empty library scaffold |
| 1.2 | Migrate store from template | `libs/game-ui/src/store/` |
| 1.3 | Migrate components from template | `libs/game-ui/src/components/` |
| 1.4 | Migrate hooks from template | `libs/game-ui/src/hooks/` |
| 1.5 | Implement theme system | `libs/game-ui/src/theme/` |
| 1.6 | Add UI primitives | `libs/game-ui/src/components/ui/` |
| 1.7 | Setup package exports | `libs/game-ui/src/index.ts` |
| 1.8 | Update template to use library | Refactored `web-game-template` |

### Phase 2: Royal Flush Game

| Step | Task | Output |
|------|------|--------|
| 2.1 | Create `apps/web-game-royal-flush` | New Nx app |
| 2.2 | Create Royal Flush theme | `src/theme/royalFlushTheme.ts` |
| 2.3 | Implement FlushCanvas | `src/game/FlushCanvas.tsx` |
| 2.4 | Implement FallingObject | `src/game/FallingObject.tsx` |
| 2.5 | Implement MultiplierRoulette | `src/game/MultiplierRoulette.tsx` |
| 2.6 | Create FlushGame orchestrator | `src/game/FlushGame.tsx` |
| 2.7 | Export assets from Figma | `src/assets/` |
| 2.8 | Wire up page.tsx | Server-side auth + client |

### Phase 3: Polish & Testing

| Step | Task |
|------|------|
| 3.1 | Add sound effects |
| 3.2 | Add bonus round support |
| 3.3 | Performance optimization |
| 3.4 | E2E testing with RGS |

---

## Single vs Multi-Round Games

### Comparison

| Aspect | Single-Round (Slots, Crash) | Multi-Round (Royal Flush, Racing) |
|--------|----------------------------|-----------------------------------|
| **Layout Preset** | `singleColumn` | `activeAndCompleted` or custom |
| **Active Rounds** | One at a time | Multiple concurrent |
| **UI Focus** | Full-screen game canvas | Game canvas + active rounds display |
| **Results Display** | Immediate full-screen overlay | Per-object results as they complete |
| **State Complexity** | Simple linear flow | Complex parallel states |
| **Template Fit** | Needs single-focus modifications | ✅ Built-in, works as-is |

### Single-Round Configuration

```tsx
// For slots, crash games (one bet at a time)
<GameWrapper
  layout={LAYOUT_PRESETS.singleColumn}
  // Full screen game, one round at a time
/>
```

### Multi-Round Configuration (Royal Flush)

```tsx
// For Royal Flush - multiple objects can be in flight
<GameWrapper
  layout={LAYOUT_PRESETS.activeAndCompleted}
  // Game canvas shows falling objects
  // Sidebar shows active + completed rounds
/>

// Or with custom layout for Royal Flush
const ROYAL_FLUSH_LAYOUT: LayoutConfig = {
  slots: [
    {
      states: [RoundViewState.ROUND_ACTIVE, RoundViewState.AWAITING_RESULTS],
      title: 'In Flight',
      showEmpty: false,
    },
    {
      states: [RoundViewState.ROUND_COMPLETE],
      title: 'Results',
      compact: true,
      maxRounds: 10,
    },
  ],
  direction: 'column',
  showNewRoundButton: true, // Always allow new bets
};
```

---

## Summary

The `web-game-template` provides a solid foundation for casino games with:

✅ **Ready to use**: State management, round lifecycle, RGS integration, bet/balance components

⚠️ **Needs modification**: Game content injection, theming, bonus rounds, animations

### Quick Start Guide

1. **For simple games**: Copy template → Implement `PlayingView` game content → Customize theme
2. **For games with bonuses**: Add bonus state → Create bonus components → Handle bonus flow
3. **For better scalability**: Extract shared UI to `libs/game-ui` → Create game-specific apps

### Next Steps

1. Decide on implementation approach (modify template vs. create new app)
2. Export assets from Figma
3. Begin Phase 1 template modifications
4. Implement Royal Flush game content

---

## References

- **Template**: `apps/web-game-template`
- **Game Client SDK**: `libs/game-client`
- **RGS Service**: `apps/service-game-gateway`
- **Figma Design**: [Royal Flush](https://www.figma.com/design/JMvbA8S4VDdtjHqDgYXBZa/WTF-Studios?node-id=25737-12149)