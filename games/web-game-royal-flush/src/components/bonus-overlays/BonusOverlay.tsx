import { useCallback } from 'react';

import { FlushRound } from '@/store/useRoyalFlushStore';

import {
  BootyCallOverlay,
  PlungerRushOverlay,
  TurdTimeOverlay,
  WeeBonusOverlay,
} from '.';

export const BonusOverlays = ({
  activeBonus,
}: {
  activeBonus?: FlushRound;
}) => {
  const handleBonusComplete = useCallback(() => {
    if (!activeBonus) return;
    // finishRound(activeBonus.roundId);
  }, [activeBonus]);

  if (!activeBonus) return null;

  return (
    <>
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
    </>
  );
};
