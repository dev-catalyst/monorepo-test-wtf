'use client';

import { useGameStore } from '@/store/useGameStore';

import { GameClient } from '@wtfstudios/game-client';
import { Bet, BetPlacedResult } from '@wtfstudios/game-client/react';

interface ReadyViewProps {
  client: GameClient;
  /** Compact mode for embedding in multi-round layout */
  compact?: boolean;
}

export function ReadyView({ client, compact = false }: ReadyViewProps) {
  const { balance, sessionId, currency, startRound, setBalance } =
    useGameStore();

  const handleBetPlaced = (result: BetPlacedResult) => {
    startRound(result.roundId, result.betAmount);
  };

  if (!sessionId) return null;

  return (
    <div className={compact ? 'ready-view' : 'ready-view text-center'}>
      <Bet
        client={client}
        balance={balance}
        currency={currency}
        onBetPlaced={handleBetPlaced}
        onBalanceUpdate={setBalance}
        compact={compact}
      />
    </div>
  );
}
