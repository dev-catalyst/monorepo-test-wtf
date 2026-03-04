import { useCallback, useMemo } from 'react';

import { useFlushStore } from '@/store/useRoyalFlushStore';

import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

import { FlushCanvas } from './FlushCanvas';
import {
  BootyCallOverlay,
  PlungerRushOverlay,
  TurdTimeOverlay,
  WeeBonusOverlay,
} from './bonus-overlays';

export function FlushGame() {
  const { rounds, removeRound } = useFlushStore();
  const client = useGameClient();

  const { setBalance } = useGameStore();

  // All active rounds (not completed)
  const activeRounds = useMemo(
    () => Object.values(rounds).filter((r) => r.status !== 'completed'),
    [rounds],
  );

  const finishRound = async (round_id: string) => {
    const response = await client.endRound({ round_id });
    setBalance(response.balance);
    removeRound(round_id);
    //TODO: SHOW WIN NOTFICATION
  };

  /** Bonus completion */
  const activeBonus = useMemo(
    () => activeRounds.find((r) => r.status === 'bonus'),
    [activeRounds],
  );
  const handleBonusComplete = useCallback(() => {
    if (!activeBonus) return;
  }, [activeBonus, removeRound]);

  return (
    <div className="relative w-full h-full">
      <FlushCanvas activeRounds={activeRounds} completeRound={finishRound} />

      {activeBonus && (
        <div className="absolute inset-0 z-50">
          {activeBonus.bonusType === 'poo' && (
            <TurdTimeOverlay onAnimationComplete={handleBonusComplete} />
          )}
          {activeBonus.bonusType === 'pee' && (
            <WeeBonusOverlay onAnimationComplete={handleBonusComplete} />
          )}
          {activeBonus.bonusType === 'phone' && (
            <BootyCallOverlay onAnimationComplete={handleBonusComplete} />
          )}
          {activeBonus.bonusType === 'plunger' && (
            <PlungerRushOverlay onAnimationComplete={handleBonusComplete} />
          )}
        </div>
      )}
    </div>
  );
}
