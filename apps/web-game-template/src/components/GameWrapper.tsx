'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';

import {
  InitialGameData,
  useInitializeGameStore,
} from '@/hooks/useInitializeGameStore';
import { useGameStore } from '@/store/useGameStore';

import { GameClient } from '@wtfstudios/game-client';
import { Balance } from '@wtfstudios/game-client/react';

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

  // Handle track event (e.g., SPIN_START) and auto-end round if closed
  const handleTrackEvent = useCallback(
    async (roundId: string) => {
      const round = getRound(roundId);
      if (!round) return;

      try {
        const response = await client.trackEvent({
          round_id: roundId,
          event_type: 'SPIN_START',
        });

        // If round is closed, automatically call end-round
        if (response.is_round_closed) {
          await handleEndRound(roundId);
        }
      } catch (error) {
        console.error('Failed to track event:', error);
      }
    },
    [client, getRound, handleEndRound],
  );

  // Handle dismiss/remove completed round
  const handleDismissRound = useCallback(
    (roundId: string) => {
      removeRound(roundId);
    },
    [removeRound],
  );

  // Auto-end round on page reload if round was closed
  const autoEndTriggered = useRef(false);
  useEffect(() => {
    if (
      !isLoading &&
      !autoEndTriggered.current &&
      latestRound?.isRoundClosed &&
      latestRound.roundId
    ) {
      autoEndTriggered.current = true;
      handleEndRound(latestRound.roundId);
    }
  }, [isLoading, latestRound, handleEndRound]);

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
      <GameHeader client={client} onBalanceUpdate={setBalance} />

      {/* Multi-round layout */}
      <MultiRoundLayout
        config={layout}
        onEndRound={handleEndRound}
        onDismissRound={handleDismissRound}
        renderNewRoundSlot={() => (
          <NewRoundPanel client={client} onTrackEvent={handleTrackEvent} />
        )}
      />
    </div>
  );
}

interface GameHeaderProps {
  client: GameClient;
  onBalanceUpdate: (balance: number) => void;
}

function GameHeader({ client, onBalanceUpdate }: GameHeaderProps) {
  const { balance, currency } = useGameStore();

  return (
    <div className="flex items-center justify-between mb-4 pb-4 border-b">
      <h1 className="text-xl font-bold">Game Template</h1>
      <Balance
        balance={balance}
        currency={currency}
        client={client}
        onBalanceUpdate={onBalanceUpdate}
        className="text-right"
      />
    </div>
  );
}

interface NewRoundPanelProps {
  client: GameClient;
  onTrackEvent?: (roundId: string) => void;
}

function NewRoundPanel({ client, onTrackEvent }: NewRoundPanelProps) {
  return (
    <div className="p-4">
      <ReadyView client={client} onTrackEvent={onTrackEvent} />
    </div>
  );
}
