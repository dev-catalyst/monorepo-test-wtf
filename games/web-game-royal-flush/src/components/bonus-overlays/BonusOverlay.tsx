import { useCallback, useState } from 'react';

import { FlushRound } from '@/store/useRoyalFlushStore';

import {
  BootyCallOverlay,
  PlungerRushOverlay,
  TurdTimeOverlay,
  WeeBonusOverlay,
} from '.';
import PhoneInHandAnimation from './PhoneInHandOverlay';

export const BonusOverlays = ({
  activeBonus,
  onAnimationComplete,
}: {
  activeBonus?: FlushRound;
  onAnimationComplete: () => void;
}) => {
  const [phoneDropReady, setPhoneDropReady] = useState(false);

  const handlePhoneDropReady = () => {
    setPhoneDropReady(true);
  };

  const handleBonusComplete = useCallback(() => {
    if (!activeBonus) return;
    onAnimationComplete();
    setPhoneDropReady(false);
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

      {activeBonus.bonusType === 'phone' && !phoneDropReady && (
        <BootyCallOverlay onAnimationComplete={handlePhoneDropReady} />
      )}

      {activeBonus.bonusType === 'phone' && phoneDropReady && (
        <PhoneInHandAnimation onSequenceComplete={handleBonusComplete} />
      )}

      {activeBonus.bonusType === 'plunger' && (
        <PlungerRushOverlay onAnimationComplete={handleBonusComplete} />
      )}
    </>
  );
};
