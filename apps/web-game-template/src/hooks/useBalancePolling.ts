import { useEffect, useRef } from 'react';

import { RoundViewState } from '@/store/types/round.types';
import { useGameStore } from '@/store/useGameStore';

import { GameClient } from '@wtfstudios/game-client';

const IDLE_POLLING_INTERVAL = 30000; // 30s when no active round
const ACTIVE_POLLING_INTERVAL = 5000; // 5s during active round

interface UseBalancePollingOptions {
  client: GameClient;
  sessionId: string;
}

/**
 * Hook to poll balance from the game client.
 * Uses dynamic intervals based on game state:
 * - 5s during active rounds (more frequent updates)
 * - 30s when idle (less frequent)
 */
export function useBalancePolling({
  client,
  sessionId,
}: UseBalancePollingOptions) {
  const setBalance = useGameStore((state) => state.setBalance);
  const currentViewState = useGameStore((state) => state.currentViewState);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const { balance } = await client.getBalance();
        setBalance(balance);
      } catch (error) {
        console.error('Failed to fetch balance:', error);
      }
    };

    // Immediate fetch
    fetchBalance();

    // Dynamic interval based on game state
    const interval =
      currentViewState === RoundViewState.ROUND_ACTIVE
        ? ACTIVE_POLLING_INTERVAL
        : IDLE_POLLING_INTERVAL;

    intervalRef.current = setInterval(fetchBalance, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [client, sessionId, setBalance, currentViewState]);
}
