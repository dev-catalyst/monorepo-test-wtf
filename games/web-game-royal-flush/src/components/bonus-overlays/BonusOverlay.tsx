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
  onAnimationComplete,
}: {
  activeBonus?: FlushRound;
  onAnimationComplete: () => void;
}) => {
  const handleBonusComplete = useCallback(() => {
    if (!activeBonus) return;
    onAnimationComplete();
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
