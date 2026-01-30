import { useEffect, useRef } from 'react';

import { useGameStore } from '../store';

export interface InitialGameData {
  currency: string;
  sessionId: string;
  balance?: number;
}

/**
 * Hook to initialize the game store with data from server components
 * Should be called once in a client component that receives server data
 */
export function useInitializeGameStore(initialData: InitialGameData) {
  const initialize = useGameStore((state) => state.initialize);
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialize(initialData);
      initialized.current = true;
    }
  }, [initialize, initialData]);
}
