'use client';

import { useEffect, useMemo, useRef } from 'react';

import { useGameTextures } from '@/hooks/useGameTextures';
import { BONUS_MODE } from '@/lib/constants';
import { getBonusAnimationType } from '@/lib/gameLogic';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

export function FlushRoundManager() {
  const client = useGameClient();
  const setBalance = useGameStore((s) => s.setBalance);

  const rounds = useFlushStore((s) => s.rounds);
  const currentRisk = useFlushStore((s) => s.currentRisk);

  const startRound = useFlushStore((s) => s.startRound);
  const completeRound = useFlushStore((s) => s.completeRound);
  const removeRound = useFlushStore((s) => s.removeRound);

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

  const { pooTexture, phoneTexture } = useGameTextures();

  const activeRounds = useMemo(
    () => Object.values(rounds).filter((r) => r.status !== 'pending'),
    [rounds],
  );

  const activeBonus = useMemo(
    () => activeRounds.find((r) => r.bonusType !== 'none'),
    [activeRounds],
  );

  useEffect(() => {
    const allRounds = Object.values(rounds);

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
          }, BONUS_MODE.WINNER_DISPLAY_DURATION);
        })
        .catch((err) => {
          console.error('[FlushRoundManager] endRound failed:', err);
          processing.current.delete(round.roundId);
        });
    }

    //2️⃣ Handle pending rounds → start animation
    for (const round of allRounds) {
      if (round.status !== 'pending') continue;
      if (processing.current.has(round.roundId)) continue;
      if (activeBonus) return;

      processing.current.add(round.roundId);

      clientRef.current
        .trackEvent({
          round_id: round.roundId,
          event_type: 'FLUSH_EVENT',
          data: { risk_level: currentRiskRef.current.toUpperCase() },
        })
        .then((response) => {
          if (!response.round_results) {
            return console.error('API response Error');
          }

          const multiplier = response.round_results.multiplier;

          const bonusType = getBonusAnimationType(
            multiplier,
            currentRiskRef.current,
          );

          let texture;
          switch (bonusType) {
            case 'poo':
              texture = pooTexture;
              break;
            case 'phone':
              texture = phoneTexture;
              break;
          }

          actionsRef.current.startRound(
            round.roundId,
            multiplier,
            bonusType,
            texture,
          );

          processing.current.delete(round.roundId);
        })
        .catch((err) => {
          console.error('[FlushRoundManager] trackEvent failed:', err);
          processing.current.delete(round.roundId);
        });
    }
  }, [rounds, activeBonus]);

  return null;
}
