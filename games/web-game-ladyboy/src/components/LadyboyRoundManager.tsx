'use client';

import { useEffect, useMemo, useRef } from 'react';

import { getBonusAnimationType } from '@/lib/gameLogic';
import { useLadyboyStore } from '@/store/useLadyboyStore';

import { GameEventType } from '@wtfstudios/game-client';
import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

/**
 * Ladyboy Round Manager
 *
 * Manages the lifecycle of game rounds:
 * 1. Pending rounds → call trackEvent to get multiplier
 * 2. Completed rounds → call endRound to settle balance
 */
export function LadyboyRoundManager() {
  const client = useGameClient();
  const setBalance = useGameStore((s) => s.setBalance);

  const rounds = useLadyboyStore((s) => s.rounds);
  const currentRisk = useLadyboyStore((s) => s.currentRisk);

  const startRound = useLadyboyStore((s) => s.startRound);
  const completeRound = useLadyboyStore((s) => s.completeRound);
  const removeRound = useLadyboyStore((s) => s.removeRound);

  const processing = useRef<Set<string>>(new Set());

  const clientRef = useRef(client);
  clientRef.current = client;

  const setBalanceRef = useRef(setBalance);
  setBalanceRef.current = setBalance;

  const actionsRef = useRef({
    startRound,
    completeRound,
    removeRound,
  });
  actionsRef.current = { startRound, completeRound, removeRound };

  const currentRiskRef = useRef(currentRisk);
  currentRiskRef.current = currentRisk;

  const allRounds = useMemo(() => Object.values(rounds), [rounds]);

  useEffect(() => {
    // 1️⃣ Handle completed rounds → settle via endRound API
    for (const round of allRounds) {
      if (round.status !== 'completed') continue;
      if (processing.current.has(round.roundId)) continue;

      processing.current.add(round.roundId);
      clientRef.current
        .endRound({ round_id: round.roundId })
        .then((response) => {
          setBalanceRef.current(response.balance);

          setTimeout(() => {
            actionsRef.current.removeRound(round.roundId);
            processing.current.delete(round.roundId);
          }, 3000); // Display winner for 3 seconds
        })
        .catch((err) => {
          console.error('[LadyboyRoundManager] endRound failed:', err);
          processing.current.delete(round.roundId);
        });
    }

    // 2️⃣ Handle pending rounds → start animation
    for (const round of allRounds) {
      if (round.status !== 'pending') continue;
      if (processing.current.has(round.roundId)) continue;

      processing.current.add(round.roundId);

      clientRef.current
        .trackEvent({
          round_id: round.roundId,
          event_type: GameEventType.LADYBOY_PLAY,
          data: { risk_level: currentRiskRef.current.toUpperCase() },
        })
        .then((response) => {
          if (!response.round_results) {
            return console.warn('No result generated yet for the round');
          }

          const multiplier = response.round_results.multiplier;

          const bonusType = getBonusAnimationType(
            multiplier,
            currentRiskRef.current,
          );

          actionsRef.current.startRound(
            round.roundId,
            multiplier,
            bonusType,
            undefined,
          );

          processing.current.delete(round.roundId);
        })
        .catch((err) => {
          console.error('[LadyboyRoundManager] trackEvent failed:', err);
          processing.current.delete(round.roundId);
        });
    }
  }, [allRounds]);

  return null;
}
