'use client';

import { useEffect, useRef } from 'react';

import { useLadyboyStore } from '@/store/useLadyboyStore';

import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

export function LadyboyRoundManager() {
  const client = useGameClient();
  const { setBalance } = useGameStore();

  const pendingSettlement = useLadyboyStore((s) => s.pendingSettlement);
  const clearSettlement = useLadyboyStore((s) => s.clearSettlement);
  const showWinner = useLadyboyStore((s) => s.showWinner);
  const resetGame = useLadyboyStore((s) => s.resetGame);

  const processing = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!pendingSettlement || processing.current.has(pendingSettlement.roundId))
      return;
    processing.current.add(pendingSettlement.roundId);

    const { roundId, type } = pendingSettlement;

    client
      .endRound({ round_id: roundId })
      .then((response) => {
        setBalance(response.balance);

        if (response.win_amount > 0) {
          const delay = type === 'win' ? 500 : 0;
          setTimeout(() => {
            showWinner(response.win_amount);
          }, delay);
        }

        clearSettlement();
        processing.current.delete(roundId);
      })
      .catch((err) => {
        console.error('[LadyboyRoundManager] endRound failed:', err);
        resetGame();
        clearSettlement();
        processing.current.delete(roundId);
      });
  }, [
    pendingSettlement,
    client,
    setBalance,
    showWinner,
    clearSettlement,
    resetGame,
  ]);

  return null;
}
