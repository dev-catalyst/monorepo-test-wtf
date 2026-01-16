'use client';

import { useCallback, useMemo } from 'react';

import { useBalancePolling } from '@/hooks/useBalancePolling';
import {
  InitialGameData,
  useInitializeGameStore,
} from '@/hooks/useInitializeGameStore';
import { useGameStore } from '@/store/useGameStore';

import { GameClient } from '@wtfstudios/game-client';

import { LAYOUT_PRESETS, LayoutConfig, MultiRoundLayout } from './rounds';
import { LoadingView, ReadyView } from './views';

interface GameWrapperProps extends InitialGameData {
  hash: string;
  gameClientURL: string;
  /** Layout configuration - defaults to activeAndCompleted */
  layout?: LayoutConfig;
}

/**
 * Client component that receives initial data from server component
 * and orchestrates the game view based on round state.
 * Supports multiple simultaneous rounds with configurable layout.
 */
export function GameWrapper({
  currency,
  sessionId,
  latestRound,
  balance,
  hash,
  gameClientURL,
  layout = LAYOUT_PRESETS.activeAndCompleted,
}: GameWrapperProps) {
  // Memoize the initial data object to prevent unnecessary re-renders
  const initialData = useMemo(
    () => ({ currency, sessionId, latestRound, balance }),
    [currency, sessionId, latestRound, balance],
  );

  // Create client instance for API calls and polling
  const client = useMemo(
    () => new GameClient({ hash, url: gameClientURL }),
    [hash, gameClientURL],
  );

  // Initialize store with server data
  useInitializeGameStore(initialData);

  // Poll balance with dynamic intervals based on game state
  useBalancePolling({ client, sessionId });

  // Store state
  const {
    isLoading,
    setAwaitingResults,
    completeRound,
    removeRound,
    setBalance,
    getRound,
  } = useGameStore();

  // Handle end round action for a specific round
  const handleEndRound = useCallback(
    async (roundId: string) => {
      const round = getRound(roundId);
      if (!round) return;

      // Transition to awaiting results state
      setAwaitingResults(roundId);

      try {
        const response = await client.endRound({
          session_id: sessionId,
          round_id: roundId,
        });

        // Update balance and complete round
        setBalance(response.balance);
        completeRound(roundId, response.win_amount);
      } catch (error) {
        console.error('Failed to end round:', error);
        // On error, could transition back to ROUND_ACTIVE or show error
      }
    },
    [
      client,
      sessionId,
      getRound,
      setAwaitingResults,
      completeRound,
      setBalance,
    ],
  );

  // Handle dismiss/remove completed round
  const handleDismissRound = useCallback(
    (roundId: string) => {
      removeRound(roundId);
    },
    [removeRound],
  );

  // Render loading state
  if (isLoading) {
    return (
      <div className="game-container min-h-[400px] flex items-center justify-center">
        <LoadingView />
      </div>
    );
  }

  return (
    <div className="game-container min-h-[400px] p-4">
      {/* Header with balance */}
      <GameHeader />

      {/* Multi-round layout */}
      <MultiRoundLayout
        config={layout}
        onEndRound={handleEndRound}
        onDismissRound={handleDismissRound}
        renderNewRoundSlot={() => <NewRoundPanel client={client} />}
      />
    </div>
  );
}

function GameHeader() {
  const { balance, currency } = useGameStore();

  return (
    <div className="flex items-center justify-between mb-4 pb-4 border-b">
      <h1 className="text-xl font-bold">Game Template</h1>
      <div className="text-right">
        <p className="text-sm text-gray-500">Balance</p>
        <p className="text-lg font-semibold">
          {balance} {currency}
        </p>
      </div>
    </div>
  );
}

interface NewRoundPanelProps {
  client: GameClient;
}

function NewRoundPanel({ client }: NewRoundPanelProps) {
  return (
    <div className="p-4">
      <ReadyView client={client} />
    </div>
  );
}
