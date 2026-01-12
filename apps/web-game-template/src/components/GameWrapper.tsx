'use client';

import { useMemo } from 'react';

import { useBalancePolling } from '@/hooks/useBalancePolling';
import {
  InitialGameData,
  useInitializeGameStore,
} from '@/hooks/useInitializeGameStore';
import { useGameStore } from '@/store/useGameStore';

import { GameClient } from '@wtfstudios/game-client';

interface GameWrapperProps extends InitialGameData {
  hash: string;
  gameClientURL: string;
}

/**
 * Client component that receives initial data from server component
 * and initializes the Zustand store
 */
export function GameWrapper({
  currency,
  sessionId,
  latestRound,
  balance,
  hash,
  gameClientURL,
}: GameWrapperProps) {
  // Memoize the initial data object to prevent unnecessary re-renders
  const initialData = useMemo(
    () => ({ currency, sessionId, latestRound, balance }),
    [currency, sessionId, latestRound, balance],
  );

  // Create client instance for polling
  const client = useMemo(
    () => new GameClient({ hash, url: gameClientURL }),
    [hash, gameClientURL],
  );

  // Initialize store with server data
  useInitializeGameStore(initialData);

  // Poll balance every 10 seconds
  useBalancePolling({ client, sessionId });

  // Use the store
  const {
    isLoading,
    currency: storeCurrency,
    sessionId: storeSessionId,
    balance: storeBalance,
  } = useGameStore();

  if (isLoading) {
    return <div>Loading game...</div>;
  }

  return (
    <div className="p-4 border rounded">
      <h2 className="text-xl font-bold mb-2">Game Template State</h2>
      <p>Session ID: {storeSessionId}</p>
      <p>
        Balance: {storeBalance} {storeCurrency}
      </p>
    </div>
  );
}
