import { useEffect, useRef } from 'react';

import { useGameStore } from '@/store/useGameStore';

import { GameClient } from '@wtfstudios/game-client';

const POLLING_INTERVAL = 30000;

interface UseBalancePollingOptions {
  client: GameClient;
  sessionId: string;
}

/**
 * Hook to poll balance from the game client every 10 seconds
 */
export function useBalancePolling({
  client,
  sessionId,
}: UseBalancePollingOptions) {
  const setBalance = useGameStore((state) => state.setBalance);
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

    fetchBalance();

    intervalRef.current = setInterval(fetchBalance, POLLING_INTERVAL);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [client, sessionId, setBalance]);
}
