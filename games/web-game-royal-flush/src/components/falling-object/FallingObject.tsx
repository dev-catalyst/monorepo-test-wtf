'use client';

import { useEffect, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { usePixiRenderer } from '@/context/PixiRendererContext';
import { ANIMATION, BONUS_MODE, GAME_SETTINGS } from '@/lib/constants';
import { getMultiplierColor } from '@/lib/gameLogic';
import { PixiFloater, PixiParticle } from '@/lib/pixiTypes';
import {
  FlushRound,
  selectCanPlaceBet,
  useFlushStore,
} from '@/store/useRoyalFlushStore';

import { useMobileDetect } from '@wtfstudios/game-ui';

import { usePeeStreamAnimation } from './animations/usePeeAnimation';
import { usePlungerAnimation } from './animations/usePlungerAnimation';

interface FallingObjectProps {
  activeRounds: FlushRound[];
  activeBonus?: FlushRound;
  onBonusStart: (roundId: string) => void;
  onRoundFinish: (roundId: string) => void;
}

export default function FallingObject({
  activeRounds,
  activeBonus,
  onBonusStart,
  onRoundFinish,
}: FallingObjectProps) {
  const assets = useAssets();
  const renderer = usePixiRenderer();

  const { isMobile: isMobileDevice } = useMobileDetect();

  const flushPlayingRef = useRef(false);

  const processedBetIds = useRef<Set<string>>(new Set());
  const activeFloaters = useRef<PixiFloater[]>([]);
  const particlesRef = useRef<PixiParticle[]>([]);

  const floaterStartTimes = useRef<Map<string, number>>(new Map());

  const activeRoundsRef = useRef(activeRounds);
  activeRoundsRef.current = activeRounds;

  const onBonusStartRef = useRef(onBonusStart);
  onBonusStartRef.current = onBonusStart;

  const onRoundFinishRef = useRef(onRoundFinish);
  onRoundFinishRef.current = onRoundFinish;

  const isPooMode = activeBonus?.bonusType === 'poo';
  const isPhoneMode = activeBonus?.bonusType === 'phone';

  const canBet = useFlushStore(selectCanPlaceBet);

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

  // Spawn Floater for normal rounds if no bonus active
  useEffect(() => {
    if (!renderer || !assets || !canBet) return;

    activeRoundsRef.current.forEach((round) => {
      if (processedBetIds.current.has(round.roundId)) return;
      if (round.bonusType && round.bonusType !== 'none')
        return onBonusStartRef.current(round.roundId);

      processedBetIds.current.add(round.roundId);

      const maxRadius = renderer.maxRadius;

      const floater = new PixiFloater(
        round.roundId,
        round.multiplier,
        round.betAmount,
        maxRadius / 2,
        round.texture,
        isMobileDevice,
        isMobileDevice,
      );

      renderer.itemsContainer.addChild(floater.sprite);

      // Set initial sprite position so we can spawn particles at the drop point
      const { width, height } = renderer.app.screen;
      const cx = width * 0.5;
      const cy = height * 0.5;
      floater.update(cx, cy);

      if (renderer.particleTexture) {
        const waterColor = 0x48c8ff;
        for (let j = 0; j < GAME_SETTINGS.INITIAL_PARTICLE_COUNT; j++) {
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

      activeFloaters.current.push(floater);
    });
  }, [activeRounds, renderer, assets, canBet]);

  // Spawn floater for some bonus round after activeBonus is active
  useEffect(() => {
    if (!renderer || !assets || !activeBonus) return;

    const round = activeBonus;

    if (processedBetIds.current.has(round.roundId)) return;
    if (!round.bonusType || round.bonusType === 'none') return;

    // Only allow poo or phone floaters
    if (round.bonusType !== 'poo' && round.bonusType !== 'phone') return;

    processedBetIds.current.add(round.roundId);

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

    /** Track spawn time for 3s timeout */
    floaterStartTimes.current.set(round.roundId, Date.now());
  }, [activeBonus, renderer, assets, isPooMode, isPhoneMode]);

  /** Ticker for floaters */
  useEffect(() => {
    if (!renderer) return;

    const POO_ANIMATION_DURATION = 3000;

    const { width, height } = renderer.app.screen;
    const centerX = width * 0.5;
    const centerY = height * 0.5;

    const circleRadius = renderer.maxRadius * 0.225;

    const tick = () => {
      // tracks whether an item is inside the multiplier circle
      let anyInsideCircle = false;
      let anyInsideBowl = false;

      for (let i = activeFloaters.current.length - 1; i >= 0; i--) {
        const floater = activeFloaters.current[i];

        floater.update(centerX, centerY);

        if (floater.radius < circleRadius) {
          anyInsideCircle = true;
        }

        if (floater.radius < renderer.maxRadius) {
          anyInsideBowl = true;
        }

        const startTime = floaterStartTimes.current.get(floater.id);
        const elapsed = startTime ? Date.now() - startTime : 0;

        const timedOut = startTime ? elapsed >= POO_ANIMATION_DURATION : false;

        if (floater.finished || timedOut) {
          if (timedOut) {
            // snap to center so particles spawn correctly
            floater.sprite.x = centerX;
            floater.sprite.y = centerY;
          }
          const splashColor = Number.parseInt(
            getMultiplierColor(floater.outcome).replace('#', ''),
            16,
          );

          // Trigger impact flash effect (Effect C)
          renderer.triggerImpact(splashColor);

          if (renderer.particleTexture) {
            for (let j = 0; j < GAME_SETTINGS.FINAL_PARTICLE_COUNT; j++) {
              const particle = new PixiParticle(
                floater.sprite.x,
                floater.sprite.y,
                splashColor,
                renderer.particleTexture,
                // 1.75, // increase scale size of particles when item reaches the center, for better visibility
              );

              renderer.particlesContainer.addChild(particle.sprite);
              particlesRef.current.push(particle);
            }
          }

          floaterStartTimes.current.delete(floater.id);

          onRoundFinishRef.current(floater.id);

          renderer.itemsContainer.removeChild(floater.sprite);
          floater.destroy();
          activeFloaters.current.splice(i, 1);

          // Freeze circle state for 500ms so it doesn't snap back immediately
          renderer.circleFreezeUntil =
            Date.now() + ANIMATION.OUTCOME_ANIMATION_FREEZE_DURATION;
        }
      }

      // Only update flags if not frozen
      if (Date.now() > renderer.circleFreezeUntil) {
        renderer.itemInsideCircle = anyInsideCircle;
        renderer.itemInsideBowl = anyInsideBowl;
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

  /* Bonus Animations */
  usePeeStreamAnimation({
    enabled: activeBonus?.bonusType === 'pee',
    onFinished: () => {
      if (activeBonus) onRoundFinishRef.current(activeBonus?.roundId);
    },
  });

  usePlungerAnimation({
    enabled: activeBonus?.bonusType === 'plunger',
    onFinished: () => {
      if (activeBonus) onRoundFinishRef.current(activeBonus.roundId);
    },
  });

  return null;
}
