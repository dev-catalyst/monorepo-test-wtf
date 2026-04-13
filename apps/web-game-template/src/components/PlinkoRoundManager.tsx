'use client';

import { useEffect, useRef } from 'react';

import { GameEventType } from '@wtfstudios/game-client';
import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

import { usePlinkoStore } from '../store/usePlinkoStore';

/**
 * Renderless component that manages the Plinko round lifecycle:
 *
 * 1. pending  → calls trackEvent to get game_results → starts drop
 * 2. landed   → calls endRound API → completes round → cleans up after delay
 */
export function PlinkoRoundManager() {
  const client = useGameClient();
  const setBalance = useGameStore((s) => s.setBalance);

  const rounds = usePlinkoStore((s) => s.rounds);
  const startDrop = usePlinkoStore((s) => s.startDrop);
  const completeRound = usePlinkoStore((s) => s.completeRound);
  const removeRound = usePlinkoStore((s) => s.removeRound);

  const processing = useRef<Set<string>>(new Set());

  const clientRef = useRef(client);
  clientRef.current = client;

  const setBalanceRef = useRef(setBalance);
  setBalanceRef.current = setBalance;

  const actionsRef = useRef({ startDrop, completeRound, removeRound });
  actionsRef.current = { startDrop, completeRound, removeRound };

  useEffect(() => {
    const allRounds = Object.values(rounds);

    // Handle pending rounds — request game result then start animation
    for (const round of allRounds) {
      if (round.status !== 'pending') continue;
      if (processing.current.has(round.roundId)) continue;
      processing.current.add(round.roundId);

      clientRef.current
        .trackEvent({
          round_id: round.roundId,
          event_type: GameEventType.PLINKO_DROP,
        })
        .then((response) => {
          const { result, multiplier } = response.round_results!;
          actionsRef.current.startDrop(round.roundId, result, multiplier);
          processing.current.delete(round.roundId);
        })
        .catch((err) => {
          console.error('[PlinkoRoundManager] trackEvent failed:', err);
          processing.current.delete(round.roundId);
        });
    }

    // Handle landed rounds — settle via endRound API
    for (const round of allRounds) {
      if (round.status !== 'landed') continue;
      if (processing.current.has(round.roundId)) continue;
      processing.current.add(round.roundId);

      clientRef.current
        .endRound({ round_id: round.roundId })
        .then((response) => {
          actionsRef.current.completeRound(round.roundId, response.win_amount);
          setBalanceRef.current(response.balance);

          setTimeout(() => {
            actionsRef.current.removeRound(round.roundId);
            processing.current.delete(round.roundId);
          }, 2000);
        })
        .catch((err) => {
          console.error('[PlinkoRoundManager] endRound failed:', err);
          processing.current.delete(round.roundId);
        });
    }
  }, [rounds]);

  return null;
}
