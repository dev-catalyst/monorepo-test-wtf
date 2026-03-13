'use client';

import { useEffect, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { usePixiRenderer } from '@/context/PixiRendererContext';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { BONUS_MODE, GAME_SETTINGS } from '@/lib/constants';
import { PixiFloater, PixiParticle } from '@/lib/pixiTypes';
import { FlushRound } from '@/store/useRoyalFlushStore';

import { usePeeStreamAnimation } from './animations/usePeeAnimation';

interface FallingObjectProps {
  activeRounds: FlushRound[];
  activeBonus?: FlushRound;
  onRoundFinish: (roundId: string) => void;
}

export default function FallingObject({
  activeRounds,
  activeBonus,
  onRoundFinish,
}: FallingObjectProps) {
  const assets = useAssets();
  const renderer = usePixiRenderer();

  const { isMobile: isMobileDevice } = useMobileDetect();

  const flushPlayingRef = useRef(false);

  const processedBetIds = useRef<Set<string>>(new Set());
  const activeFloaters = useRef<PixiFloater[]>([]);
  const particlesRef = useRef<PixiParticle[]>([]);

  const activeRoundsRef = useRef(activeRounds);
  activeRoundsRef.current = activeRounds;

  const onRoundFinishRef = useRef(onRoundFinish);
  onRoundFinishRef.current = onRoundFinish;

  const isPooMode = activeBonus?.bonusType === 'poo';
  const isPhoneMode = activeBonus?.bonusType === 'phone';

  usePeeStreamAnimation({
    enabled: activeBonus?.bonusType === 'pee',
    onFinished: () => {
      if (activeBonus) onRoundFinishRef.current(activeBonus?.roundId);
    },
  });

  // Initialize flush sound as looping
  useEffect(() => {
    if (assets.sounds.flush) {
      assets.sounds.flush.loop = true;
      assets.sounds.flush.volume = 0.5;
    }

    return () => {
      if (assets.sounds.flush) {
        assets.sounds.flush.pause();
        assets.sounds.flush.currentTime = 0;
      }
    };
  }, [assets]);

  /** Spawn new floaters or trigger bonus animations */
  useEffect(() => {
    if (!renderer || !assets) return;

    activeRoundsRef.current.forEach((round) => {
      if (processedBetIds.current.has(round.roundId)) return;
      processedBetIds.current.add(round.roundId);

      // Bonus round -> trigger bonus logic (Pee)
      if (
        round.bonusType &&
        round.bonusType !== 'none' &&
        round.bonusType !== 'poo' &&
        round.bonusType !== 'phone'
      ) {
        return;
      }

      const maxRadius = renderer.maxRadius;

      const customSize = isPooMode
        ? isMobileDevice
          ? BONUS_MODE.POO_SIZE_MOBILE
          : BONUS_MODE.POO_SIZE
        : isPhoneMode
          ? isMobileDevice
            ? BONUS_MODE.PHONE_SIZE_MOBILE
            : BONUS_MODE.PHONE_SIZE
          : undefined;

      const floater = new PixiFloater(
        round.roundId,
        round.multiplier,
        round.betAmount,
        maxRadius / 2,
        round.texture,
        isMobileDevice,
        isMobileDevice,
        customSize,
        isPooMode,
        isPhoneMode,
      );

      renderer.itemsContainer.addChild(floater.sprite);
      activeFloaters.current.push(floater);
    });
  }, [activeRounds, renderer, assets, activeBonus, isPooMode, isPhoneMode]);

  /** Ticker for floaters */
  useEffect(() => {
    if (!renderer) return;

    const { width, height } = renderer.app.screen;
    const centerX = width * 0.5;
    const centerY = height * 0.5;

    const tick = () => {
      for (let i = activeFloaters.current.length - 1; i >= 0; i--) {
        const floater = activeFloaters.current[i];
        floater.update(centerX, centerY);

        if (floater.finished) {
          // Spawn water-colored particles when item hits center
          if (renderer.particleTexture) {
            // Water blue color
            const waterColor = 0x48c8ff;

            for (let j = 0; j < GAME_SETTINGS.PARTICLE_COUNT; j++) {
              const particle = new PixiParticle(
                floater.sprite.x,
                floater.sprite.y,
                waterColor,
                renderer.particleTexture,
              );
              renderer.particlesContainer.addChild(particle.sprite);
              particlesRef.current.push(particle);
            }
          }

          onRoundFinishRef.current(floater.id);

          renderer.itemsContainer.removeChild(floater.sprite);
          floater.destroy();
          activeFloaters.current.splice(i, 1);
        }
      }

      // Control flush sound based on active items
      const hasFloaters = activeFloaters.current.length > 0;

      if (hasFloaters && !flushPlayingRef.current) {
        assets.sounds.flush?.play();
        flushPlayingRef.current = true;
      }

      if (!hasFloaters && flushPlayingRef.current) {
        assets.sounds.flush?.pause();
        assets.sounds.flush.currentTime = 0;
        flushPlayingRef.current = false;
      }
      // Update and remove dead particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const particle = particlesRef.current[i];
        const alive = particle.update();
        if (!alive) {
          renderer.particlesContainer.removeChild(particle.sprite);
          particle.destroy();
          particlesRef.current.splice(i, 1);
        }
      }
    };

    renderer.app.ticker.add(tick);
    return () => {
      activeFloaters.current.forEach((f) => {
        renderer?.itemsContainer.removeChild(f.sprite);
        f.destroy();
      });

      particlesRef.current.forEach((p) => {
        renderer?.particlesContainer.removeChild(p.sprite);
        p.destroy();
      });

      activeFloaters.current = [];
      particlesRef.current = [];
      renderer.app.ticker.remove(tick);
    };
  }, [renderer, assets]);

  return null;
}
