# RGS Client Service - Shared Architecture

> How one client library serves multiple game UIs in the WTF Studios monorepo

## Overview

The RGS Client is a **shared NX library** (`libs/game-client`) that provides a unified interface for all game UIs to communicate with the Remote Gaming Server (RGS). Based on the [Stake Engine](https://stake-engine.com/docs/front-end/flowchart) architecture pattern.

**Key Principle:** Write once, use everywhere.

```
┌──────────────────────────────────────────────────────────────┐
│                    libs/game-client                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │  RGSClient   │  │    Types     │  │ React Hooks  │        │
│  │  (Core API)  │  │  (Shared)    │  │  (Optional)  │        │
│  └──────────────┘  └──────────────┘  └──────────────┘        │
└──────────────────────────────────────────────────────────────┘
            │               │               │
    ┌───────┴───────┬───────┴───────┬───────┴───────┐
    ▼               ▼               ▼               ▼
┌────────┐     ┌─────────┐     ┌────────┐      ┌────────┐
│ Slots  │     │Blackjack│     │  WTC   │      │ Crash  │
│  Game  │     │  Game   │     │  Game  │      │  Game  │
└────────┘     └─────────┘     └────────┘      └────────┘
    │               │               │               │
    └───────────────┴───────────────┴───────────────┘
                            │
                            ▼
              ┌───────────────────────────┐
              │   RGS Backend Server      │
              │  (service-game-gateway)   │
              └───────────────────────────┘
```

## What's Shared vs Game-Specific

| Shared (in game-client) | Game-Specific |
|------------------------|---------------|
| `useGame()` hook | Event type definitions |
| `placeBet()`, `endRound()` | UI components & animations |
| Balance management | Game logic (reels, cards, etc.) |
| Session handling | Visual rendering |
| Error handling | User interactions |

## Usage Pattern

The same pattern is used in every game - Slots, Blackjack, WTC, Crash:

```tsx
import { useGame } from '@wtfstudios/game-client';

function AnyGame() {
  const { placeBet, endRound, trackEvent } = useGame();
  
  const handlePlay = async () => {
    await placeBet(betAmount);           // Same API
    await trackEvent(gameSpecificEvent); // Different event types per game
    await endRound();                    // Same API
  };
}
```

---

## Core Implementation

### RGS Client Class

```typescript
// libs/game-client/src/lib/client/game-client.ts

import { Fetcher } from './fetcher';
import { AmountConverter } from './amount-converter';
import { URLParser } from './url-parser';
import type {
  AuthenticateResponse,
  BalanceResponse,
  PlayRequest,
  PlayResponse,
  EndRoundResponse,
  EventRequest,
  EventResponse,
} from '../types';

export class RGSClient {
  private fetcher: Fetcher;
  private config: { sessionID: string; rgsUrl: string };

  constructor(options?: { sessionID?: string; rgsUrl?: string }) {
    // Auto-parse from URL if not provided
    this.config = {
      sessionID: options?.sessionID ?? URLParser.getParam('sessionID'),
      rgsUrl: options?.rgsUrl ?? URLParser.getParam('rgs_url'),
    };
    
    this.fetcher = new Fetcher(this.config.rgsUrl);
  }

  /**
   * Authenticate session and get initial config
   * Called once when game loads
   */
  async authenticate(): Promise<AuthenticateResponse> {
    return this.fetcher.post('/wallet/authenticate', {
      sessionID: this.config.sessionID,
    });
  }

  /**
   * Get current balance
   * Called periodically for sync
   */
  async getBalance(): Promise<BalanceResponse> {
    return this.fetcher.post('/wallet/balance', {
      sessionID: this.config.sessionID,
    });
  }

  /**
   * Place a bet and start a round
   * Amount is automatically converted (×1,000,000)
   */
  async placeBet(amount: number, mode: string = 'BASE'): Promise<PlayResponse> {
    return this.fetcher.post('/wallet/play', {
      sessionID: this.config.sessionID,
      amount: AmountConverter.toAPI(amount), // $1.00 → 1000000
      mode,
    });
  }

  /**
   * End current round and receive payout
   */
  async endRound(): Promise<EndRoundResponse> {
    return this.fetcher.post('/wallet/end-round', {
      sessionID: this.config.sessionID,
    });
  }

  /**
   * Track game event (generic - works for any game type)
   * The event payload is typed by each game
   */
  async trackEvent<T>(event: T): Promise<EventResponse> {
    return this.fetcher.post('/bet/event', {
      sessionID: this.config.sessionID,
      event,
    });
  }
}
```

---

## Shared TypeScript Types

```typescript
// libs/game-client/src/lib/types/index.ts

// ============ CORE TYPES (Same for all games) ============

export interface Balance {
  amount: number;  // In API format (×1,000,000)
  currency: string;
}

export interface BetConfig {
  minBet: number;
  maxBet: number;
  stepBet: number;
  defaultBetLevel: number;
  betLevels: number[];
}

export interface Jurisdiction {
  socialCasino: boolean;
  disabledFullscreen: boolean;
  disabledTurbo: boolean;
  disabledAutoPlay: boolean;
}

export interface SessionConfig {
  balance: Balance;
  config: BetConfig & { jurisdiction: Jurisdiction };
  round?: RoundState;
}

export interface RoundState {
  roundID: string;
  status: 'active' | 'completed';
  betAmount: number;
  payoutMultiplier?: number;
  events: unknown[];
}

// ============ GENERIC EVENT TYPE ============
// Each game extends this with their specific event data

export interface GameEvent<T = unknown> {
  type: string;
  timestamp: number;
  data: T;
}

// ============ API RESPONSES ============

export interface AuthenticateResponse extends SessionConfig {
  status: StatusResponse;
}

export interface PlayResponse {
  status: StatusResponse;
  balance: Balance;
  round: RoundState;
}

export interface BalanceResponse {
  status: StatusResponse;
  balance: Balance;
}

export interface StatusResponse {
  statusCode: 'SUCCESS' | 'ERR_IPB' | 'ERR_IS' | 'ERR_ATE' | 'ERR_GLE';
  statusMessage?: string;
}
```

---

## Shared React Hooks

### useGame Hook

```typescript
// libs/game-client/src/lib/hooks/useGame.ts

import { useState, useEffect, useCallback, useRef } from 'react';
import { RGSClient } from '../client/game-client';
import type { SessionConfig, Balance, BetConfig, RoundState } from '../types';

export interface UseGameReturn {
  // State
  isReady: boolean;
  isLoading: boolean;
  error: string | null;
  balance: Balance | null;
  config: BetConfig | null;
  
  // Actions
  placeBet: (amount: number, mode?: string) => Promise<void>;
  endRound: () => Promise<void>;
  trackEvent: <T>(event: T) => Promise<void>;
  refreshBalance: () => Promise<void>;
  
  // Round state
  currentRound: RoundState | null;
  
  // Client instance (for advanced usage)
  client: RGSClient;
}

export function useGame(): useGameReturn {
  const clientRef = useRef<RGSClient>(new RGSClient());
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [config, setConfig] = useState<BetConfig | null>(null);
  const [currentRound, setCurrentRound] = useState<RoundState | null>(null);

  // Initialize on mount
  useEffect(() => {
    const init = async () => {
      try {
        const response = await clientRef.current.authenticate();
        
        if (response.status.statusCode !== 'SUCCESS') {
          throw new Error(response.status.statusMessage);
        }
        
        setBalance(response.balance);
        setConfig(response.config);
        setCurrentRound(response.round ?? null);
        setIsReady(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Authentication failed');
      } finally {
        setIsLoading(false);
      }
    };
    
    init();
  }, []);

  // Periodic balance sync
  useEffect(() => {
    if (!isReady) return;
    
    const interval = setInterval(async () => {
      const response = await clientRef.current.getBalance();
      setBalance(response.balance);
    }, 30000);
    
    return () => clearInterval(interval);
  }, [isReady]);

  const placeBet = useCallback(async (amount: number, mode = 'BASE') => {
    setIsLoading(true);
    try {
      const response = await clientRef.current.placeBet(amount, mode);
      setBalance(response.balance);
      setCurrentRound(response.round);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const endRound = useCallback(async () => {
    const response = await clientRef.current.endRound();
    setBalance(response.balance);
    setCurrentRound(null);
  }, []);

  const trackEvent = useCallback(async <T,>(event: T) => {
    await clientRef.current.trackEvent(event);
  }, []);

  const refreshBalance = useCallback(async () => {
    const response = await clientRef.current.getBalance();
    setBalance(response.balance);
  }, []);

  return {
    isReady,
    isLoading,
    error,
    balance,
    config,
    placeBet,
    endRound,
    trackEvent,
    refreshBalance,
    currentRound,
    client: clientRef.current,
  };
}
```

---

## Game-Specific Implementations

### 🎰 Slot Machine Game

```tsx
// apps/game-slot-machine/src/app/SlotGame.tsx

import { useGame, GameEvent } from '@wtfstudios/game-client';
import { useState } from 'react';

// Game-specific event type
interface SlotSpinEvent {
  reels: number[][];      // Final reel positions
  winLines: number[];     // Winning paylines
  multiplier: number;     // Win multiplier
  isBonus: boolean;       // Triggered bonus?
}

// Extend the generic GameEvent
type SlotEvent = GameEvent<SlotSpinEvent>;

export function SlotGame() {
  const { 
    isReady, 
    balance, 
    config, 
    placeBet, 
    endRound, 
    trackEvent,
    currentRound 
  } = useGame();
  
  const [betAmount, setBetAmount] = useState(config?.defaultBetLevel ?? 100);
  const [isSpinning, setIsSpinning] = useState(false);
  const [reels, setReels] = useState<number[][]>([]);

  const handleSpin = async () => {
    setIsSpinning(true);
    
    // 1. Place bet via shared client
    await placeBet(betAmount, 'BASE');
    
    // 2. Animate reels (game-specific logic)
    const spinResult = await animateReels();
    
    // 3. Track spin event with SLOT-SPECIFIC data
    await trackEvent<SlotSpinEvent>({
      type: 'SPIN_COMPLETE',
      timestamp: Date.now(),
      data: {
        reels: spinResult.reels,
        winLines: spinResult.winLines,
        multiplier: spinResult.multiplier,
        isBonus: spinResult.isBonus,
      }
    });
    
    // 4. End round
    await endRound();
    
    setIsSpinning(false);
  };

  if (!isReady) return <Loading />;

  return (
    <div className="slot-game">
      <Balance amount={balance?.amount} currency={balance?.currency} />
      <SlotReels reels={reels} spinning={isSpinning} />
      <BetSelector 
        value={betAmount} 
        onChange={setBetAmount}
        levels={config?.betLevels}
      />
      <SpinButton onClick={handleSpin} disabled={isSpinning} />
    </div>
  );
}
```

---

### 🃏 Blackjack Game

```tsx
// apps/game-blackjack/src/app/BlackjackGame.tsx

import { useGame, GameEvent } from '@wtfstudios/game-client';
import { useState } from 'react';

// Game-specific event types for Blackjack
interface CardDealtEvent {
  card: { suit: string; value: string };
  to: 'player' | 'dealer';
  handValue: number;
}

interface PlayerActionEvent {
  action: 'hit' | 'stand' | 'double' | 'split';
  handValue: number;
}

interface RoundResultEvent {
  playerHand: number;
  dealerHand: number;
  result: 'win' | 'lose' | 'push' | 'blackjack';
  payout: number;
}

// Union type for all Blackjack events
type BlackjackEvent = 
  | GameEvent<CardDealtEvent>
  | GameEvent<PlayerActionEvent>
  | GameEvent<RoundResultEvent>;

export function BlackjackGame() {
  const { 
    isReady, 
    balance, 
    config, 
    placeBet, 
    endRound, 
    trackEvent 
  } = useGame();  // SAME HOOK!
  
  const [gameState, setGameState] = useState<'betting' | 'playing' | 'result'>('betting');
  const [playerCards, setPlayerCards] = useState<Card[]>([]);
  const [dealerCards, setDealerCards] = useState<Card[]>([]);

  const handleDeal = async (betAmount: number) => {
    // 1. Place bet via shared client
    await placeBet(betAmount, 'BASE');
    setGameState('playing');
    
    // 2. Deal initial cards
    const { playerCard1, playerCard2, dealerCard } = await dealCards();
    
    // 3. Track card events with BLACKJACK-SPECIFIC data
    await trackEvent<CardDealtEvent>({
      type: 'CARD_DEALT',
      timestamp: Date.now(),
      data: { card: playerCard1, to: 'player', handValue: calculateHand([playerCard1]) }
    });
    
    await trackEvent<CardDealtEvent>({
      type: 'CARD_DEALT',
      timestamp: Date.now(),
      data: { card: playerCard2, to: 'player', handValue: calculateHand([playerCard1, playerCard2]) }
    });
  };

  const handleHit = async () => {
    const newCard = await drawCard();
    setPlayerCards(prev => [...prev, newCard]);
    
    // Track player action
    await trackEvent<PlayerActionEvent>({
      type: 'PLAYER_ACTION',
      timestamp: Date.now(),
      data: { 
        action: 'hit', 
        handValue: calculateHand([...playerCards, newCard]) 
      }
    });
  };

  const handleStand = async () => {
    // Track stand action
    await trackEvent<PlayerActionEvent>({
      type: 'PLAYER_ACTION',
      timestamp: Date.now(),
      data: { action: 'stand', handValue: calculateHand(playerCards) }
    });
    
    // Dealer plays, determine result
    const result = await playDealerHand();
    
    // Track result
    await trackEvent<RoundResultEvent>({
      type: 'ROUND_RESULT',
      timestamp: Date.now(),
      data: result
    });
    
    // End round via shared client
    await endRound();
    setGameState('result');
  };

  // ... render game UI
}
```

---

### 🐔 What The Cluck Game

```tsx
// apps/game-what-the-cluck/src/app/WTCGame.tsx

import { useGame, GameEvent } from '@wtfstudios/game-client';
import { useState } from 'react';

// Game-specific events for What The Cluck (racing game)
interface RaceStartEvent {
  chickens: { id: string; name: string; odds: number }[];
  selectedChicken: string;
}

interface RaceProgressEvent {
  positions: { chickenId: string; position: number }[];
  lap: number;
}

interface RaceFinishEvent {
  winner: string;
  finalPositions: string[];
  playerWon: boolean;
  payout: number;
}

type WTCEvent = 
  | GameEvent<RaceStartEvent>
  | GameEvent<RaceProgressEvent>
  | GameEvent<RaceFinishEvent>;

export function WTCGame() {
  const { 
    isReady, 
    balance, 
    config, 
    placeBet, 
    endRound, 
    trackEvent 
  } = useGame();  // SAME HOOK - different game!
  
  const [selectedChicken, setSelectedChicken] = useState<string | null>(null);
  const [raceState, setRaceState] = useState<'selecting' | 'racing' | 'finished'>('selecting');

  const handleStartRace = async (betAmount: number) => {
    if (!selectedChicken) return;
    
    // 1. Place bet via shared client
    await placeBet(betAmount, 'BASE');
    
    // 2. Track race start with WTC-SPECIFIC data
    await trackEvent<RaceStartEvent>({
      type: 'RACE_START',
      timestamp: Date.now(),
      data: {
        chickens: getAvailableChickens(),
        selectedChicken,
      }
    });
    
    setRaceState('racing');
    
    // 3. Simulate race with progress events
    await simulateRace();
  };

  const simulateRace = async () => {
    for (let lap = 1; lap <= 3; lap++) {
      await delay(2000);
      
      // Track progress
      await trackEvent<RaceProgressEvent>({
        type: 'RACE_PROGRESS',
        timestamp: Date.now(),
        data: {
          positions: getCurrentPositions(),
          lap,
        }
      });
    }
    
    // Determine winner
    const result = determineWinner();
    
    // Track finish
    await trackEvent<RaceFinishEvent>({
      type: 'RACE_FINISH',
      timestamp: Date.now(),
      data: {
        winner: result.winner,
        finalPositions: result.positions,
        playerWon: result.winner === selectedChicken,
        payout: result.payout,
      }
    });
    
    // End round
    await endRound();
    setRaceState('finished');
  };

  // ... render game UI
}
```

---

## NX Monorepo Structure

```
wtf-monorepo/
├── apps/
│   ├── game-slot-machine/          # Slot game UI
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── SlotGame.tsx    # Uses useGame()
│   │   │   │   └── types.ts        # SlotEvent types
│   │   │   └── main.tsx
│   │   └── project.json
│   │
│   ├── game-blackjack/             # Blackjack game UI
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── BlackjackGame.tsx
│   │   │   │   └── types.ts        # CardEvent types
│   │   │   └── main.tsx
│   │   └── project.json
│   │
│   ├── game-what-the-cluck/        # WTC racing game
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── WTCGame.tsx
│   │   │   │   └── types.ts        # RaceEvent types
│   │   │   └── main.tsx
│   │   └── project.json
│   │
│   └── service-game-aggregator/   # RGS Backend
│       └── ...
│
├── libs/
│   ├── game-client/                 # ⭐ SHARED RGS CLIENT
│   │   ├── src/
│   │   │   ├── lib/
│   │   │   │   ├── client/
│   │   │   │   │   ├── game-client.ts
│   │   │   │   │   ├── fetcher.ts
│   │   │   │   │   └── amount-converter.ts
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useGame.ts
│   │   │   │   │   ├── useWallet.ts
│   │   │   │   │   └── useBetLevels.ts
│   │   │   │   └── types/
│   │   │   │       └── index.ts
│   │   │   └── index.ts            # Public exports
│   │   └── project.json
│   │
│   └── common/                     # Other shared utils
│       └── ...
│
└── tsconfig.base.json              # Path aliases
```

### TypeScript Path Configuration

```json
// tsconfig.base.json
{
  "compilerOptions": {
    "paths": {
      "@wtfstudios/game-client": ["libs/game-client/src/index.ts"],
      "@wtfstudios/common": ["libs/common/src/index.ts"]
    }
  }
}
```

---

## API Reference

### Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/wallet/authenticate` | POST | Validate session, get config & balance |
| `/wallet/balance` | POST | Get current balance |
| `/wallet/play` | POST | Place bet, start round |
| `/wallet/end-round` | POST | End round, receive payout |
| `/bet/event` | POST | Track game events |

### Error Codes

| Code | Description |
|------|-------------|
| `SUCCESS` | Operation successful |
| `ERR_IPB` | Insufficient player balance |
| `ERR_IS` | Invalid session token |
| `ERR_ATE` | Authentication token expired |
| `ERR_GLE` | Gambling limits exceeded |

### Money Format

Amounts use 6 decimal precision (×1,000,000):

| API Value | Display Value |
|-----------|---------------|
| 100,000 | $0.10 |
| 1,000,000 | $1.00 |
| 10,000,000 | $10.00 |
| 100,000,000 | $100.00 |

---

## Summary Table

| Game | Event Types | Uses from game-client | Game-Specific Logic |
|------|-------------|---------------------|---------------------|
| 🎰 Slots | `SlotSpinEvent` | useGame(), placeBet(), trackEvent() | Reel animations, payline calculation |
| 🃏 Blackjack | `CardDealtEvent`, `PlayerActionEvent` | useGame(), placeBet(), trackEvent() | Card dealing, hand calculation |
| 🐔 WTC | `RaceStartEvent`, `RaceFinishEvent` | useGame(), placeBet(), trackEvent() | Race simulation, chicken selection |
| 📈 Crash | `CrashMultiplierEvent` | useGame(), placeBet(), trackEvent() | Multiplier curve, cash out timing |

---

## Key Benefits

- **Single source of truth** for RGS communication
- **Type-safe** with generic `GameEvent<T>`
- **Consistent API** across all games
- **Easy to maintain** - fix once, apply everywhere
- **Flexible** - each game defines its own event types

---

## Related Documentation

- [Stake Engine RGS Documentation](https://stake-engine.com/docs/front-end/flowchart)
- [Stake Engine Client (GitHub)](https://github.com/Raw-Fun-Gaming/stake-engine-client)
- [WTF Game Aggregator API Documentation](./API_Documentation.pdf)
