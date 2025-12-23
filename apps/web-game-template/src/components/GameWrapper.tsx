'use client';

import { useMemo } from 'react';

import {
  InitialGameData,
  useInitializeGameStore,
} from '@/hooks/useInitializeGameStore';
import { useGameStore } from '@/store/useGameStore';

/**
 * Client component that receives initial data from server component
 * and initializes the Zustand store
 */
export function GameWrapper({
  currency,
  gameId,
  playerId,
  merchantId,
  sessionId,
}: InitialGameData) {
  // Memoize the initial data object to prevent unnecessary re-renders
  const initialData = useMemo(
    () => ({ currency, gameId, playerId, merchantId, sessionId }),
    [currency, gameId, playerId, merchantId, sessionId],
  );

  // Initialize store with server data
  useInitializeGameStore(initialData);

  // Use the store
  const {
    isLoading,
    currency: storeCurrency,
    gameId: storeGameId,
    playerId: storePlayerId,
    merchantId: storeMerchantId,
    sessionId: storeSessionId,
  } = useGameStore();

  if (isLoading) {
    return <div>Loading game...</div>;
  }

  return (
    <div className="p-4 border rounded">
      <h2 className="text-xl font-bold mb-2">Game Template State</h2>
      <p>Currency: {storeCurrency}</p>
      <p>Game ID: {storeGameId}</p>
      <p>Player ID: {storePlayerId}</p>
      <p>Merchant ID: {storeMerchantId}</p>
      <p>Session ID: {storeSessionId}</p>
    </div>
  );
}
