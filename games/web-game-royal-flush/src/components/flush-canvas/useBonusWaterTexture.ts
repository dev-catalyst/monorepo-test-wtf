import { useEffect, useMemo } from 'react';

import { useAssets } from '@/context/AssetContext';
import { usePixiRenderer } from '@/context/PixiRendererContext';
import { useFlushStore } from '@/store/useRoyalFlushStore';

export function useFlushBonusWaterTextures() {
  const { water, peeWater, pooWater, phoneWater, plungerWater } = useAssets();

  const { rounds } = useFlushStore();

  // All active rounds (not completed)
  const activeRounds = useMemo(
    () => Object.values(rounds).filter((r) => r.status !== 'pending'),
    [rounds],
  );

  /** Bonus overlay */
  const activeBonus = useMemo(
    () => activeRounds.find((r) => r.status === 'bonus'),
    [activeRounds],
  );

  const renderer = usePixiRenderer();

  useEffect(() => {
    if (!renderer) return;

    let timer: NodeJS.Timeout | null = null;

    switch (activeBonus?.bonusType) {
      case 'pee':
        renderer.loadWaterImage(peeWater);
        return;

      case 'poo':
        renderer.loadWaterImage(pooWater);
        return;

      case 'phone':
        renderer.loadWaterImage(phoneWater);
        return;

      case 'plunger':
        renderer.loadWaterImage(plungerWater);
        return;
    }

    timer = setTimeout(() => {
      renderer.loadWaterImage(water);
    }, 100);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [renderer, activeBonus]);
}
