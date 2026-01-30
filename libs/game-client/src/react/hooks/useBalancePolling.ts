import { useEffect, useRef } from 'react';

import { GameClient } from '../../client';

const POLLING_INTERVAL = 30000; // 30s

export interface UseBalancePollingOptions {
  client: GameClient;
  onBalanceUpdate: (balance: number) => void;
}

/**
 * Hook to poll balance from the game client.
 * Fetches balance every 30 seconds.
 * Pauses polling when the window is not visible.
 */
export function useBalancePolling({
  client,
  onBalanceUpdate,
}: UseBalancePollingOptions) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const initialized = useRef(false);
  const onBalanceUpdateRef = useRef(onBalanceUpdate);

  // Keep the callback ref up to date
  useEffect(() => {
    onBalanceUpdateRef.current = onBalanceUpdate;
  }, [onBalanceUpdate]);

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const { balance } = await client.getBalance();
        onBalanceUpdateRef.current(balance);
      } catch (error) {
        // TODO: Error handling
        console.error('Failed to fetch balance:', error);
      }
    };

    const startPolling = () => {
      if (intervalRef.current) return;
      intervalRef.current = setInterval(fetchBalance, POLLING_INTERVAL);
    };

    const stopPolling = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };

    const resume = () => {
      fetchBalance();
      startPolling();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopPolling();
      } else {
        resume();
      }
    };

    if (!document.hidden) {
      if (!initialized.current) {
        initialized.current = true;
        fetchBalance();
      }
      startPolling();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [client]);
}
