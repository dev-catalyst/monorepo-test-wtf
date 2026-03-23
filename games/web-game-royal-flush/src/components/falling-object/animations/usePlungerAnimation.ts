'use client';

import { useEffect, useRef } from 'react';

import * as PIXI from 'pixi.js';
import { useAssets } from '@/context/AssetContext';
import { usePixiRenderer } from '@/context/PixiRendererContext';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { BONUS_MODE } from '@/lib/constants';

type PlungerPhase = 'approach' | 'plunged' | 'pullout' | 'finished';

interface PlungerAnimationState {
  angle: number;
  flowAngle: number;
  swingSpeed: number;
  swingAmplitude: number;
  flowWobble: number;
  directionBias: number;
  baseHeight: number;
  animationStartTime: number;
  phase: PlungerPhase;
  phaseSwitchTime: number;
}

interface UsePlungerAnimationProps {
  enabled: boolean;
  onFinished: () => void;
}

export function usePlungerAnimation({
  enabled,
  onFinished,
}: UsePlungerAnimationProps): void {
  const renderer = usePixiRenderer();
  const { plunger: plungerTexture, plungerSuccess: plungerSuccessTexture } =
    useAssets();

  const { sounds } = useAssets();
  const { isMobile } = useMobileDetect();

  const plungerSpriteRef = useRef<PIXI.Sprite | null>(null);
  const animationStateRef = useRef<PlungerAnimationState | null>(null);
  const suckerSoundPlayedRef = useRef(false);

  const plungerSuckerSound = sounds.plungerSuckerSound;
  plungerSuckerSound.volume = 0.7;
  plungerSuckerSound.loop = false;

  useEffect(() => {
    if (!renderer || !enabled || !plungerTexture) return;

    const app = renderer.app;

    const centerX = app.screen.width / 2;
    const centerY = app.screen.height / 2;
    const maxRadius = renderer.maxRadius || 200;
    const bottomEdge = centerY + maxRadius * 0.75;
    const screenHeight = app.screen.height;

    const APPROACH_DURATION = 2000;
    const PLUNGE_HOLD_DURATION = 1000;
    const PULLOUT_DURATION = 1000;

    /** Create sprite - size based on screen type */
    const isSmallDesktop = !isMobile && screenHeight < 700;
    const plungerSize = isMobile
      ? BONUS_MODE.PLUNGER_SIZE_MOBILE
      : isSmallDesktop
        ? BONUS_MODE.PLUNGER_SIZE_SMALL_DESKTOP
        : BONUS_MODE.PLUNGER_SIZE;

    const plunger = new PIXI.Sprite(plungerTexture);
    plunger.anchor.set(0.5, 0.8);
    plunger.width = plungerSize;
    plunger.height = plungerSize * 2.2;

    renderer.particlesContainer.addChild(plunger);
    plungerSpriteRef.current = plunger;

    /** Init state */
    suckerSoundPlayedRef.current = false;

    animationStateRef.current = {
      angle: Math.random() * Math.PI * 2,
      flowAngle: Math.random() * Math.PI * 2,
      swingSpeed: 0.02 + Math.random() * 0.01,
      swingAmplitude: maxRadius * (0.35 + Math.random() * 0.15),
      flowWobble: 0.03 + Math.random() * 0.015,
      directionBias: (Math.random() - 0.5) * 0.6,
      baseHeight: plunger.height,
      animationStartTime: Date.now(),
      phase: 'approach',
      phaseSwitchTime: 0,
    };

    // Pause the vortex spin immediately when plunger starts
    renderer.spinSpeedOverride = 0;

    const animate = () => {
      const sprite = plungerSpriteRef.current;
      const state = animationStateRef.current;

      if (!sprite || !state) return;

      /** =========================
       * APPROACH PHASE (~2s)
       * ========================= */
      if (state.phase === 'approach') {
        const elapsed = Date.now() - state.animationStartTime;
        const progress = Math.min(elapsed / APPROACH_DURATION, 1);

        state.angle += state.swingSpeed;
        state.flowAngle += state.flowWobble;

        const swingDecay = 1 - progress * progress;

        const horizontalSwing =
          (Math.sin(state.angle) * state.swingAmplitude +
            state.directionBias * state.swingAmplitude * 0.5) *
          swingDecay;

        const wobbleX = Math.sin(state.flowAngle * 1.5) * 10 * swingDecay;

        const heightVariationAmount =
          0.275 + Math.sin(state.angle * 0.7) * 0.125;

        const dynamicHeight =
          state.baseHeight *
          (1 + Math.sin(state.angle * 1.5) * heightVariationAmount);

        sprite.x = centerX + horizontalSwing + wobbleX;
        sprite.y = bottomEdge;
        sprite.height = dynamicHeight;

        sprite.rotation =
          Math.sin(state.angle) * 0.18 * swingDecay +
          Math.sin(state.flowAngle) * 0.08 * swingDecay;

        /** Keep vortex spin paused during approach */
        renderer.spinSpeedOverride = 0;

        /** Reach center after ~2s */
        if (progress >= 1) {
          state.phase = 'plunged';
          state.phaseSwitchTime = Date.now();

          sprite.x = centerX;
          sprite.rotation = 0;

          // Resume normal vortex spin immediately
          renderer.spinSpeedOverride = undefined;

          if (plungerSuccessTexture) {
            sprite.texture = plungerSuccessTexture;
          }

          if (!suckerSoundPlayedRef.current) {
            plungerSuckerSound.play();
            suckerSoundPlayedRef.current = true;
          }
        }
      } else if (state.phase === 'plunged') {
        /** =========================
         * PLUNGED HOLD (~1s)
         * ========================= */
        sprite.x = centerX;
        sprite.y =
          bottomEdge +
          (isSmallDesktop
            ? BONUS_MODE.PLUNGER_SUCCESS_Y_OFFSET_SMALL_DESKTOP
            : 0);
        sprite.rotation = 0;

        /** Keep vortex spinning at normal speed */
        // spinSpeedOverride stays undefined (normal speed)

        if (Date.now() - state.phaseSwitchTime >= PLUNGE_HOLD_DURATION) {
          state.phase = 'pullout';
          state.phaseSwitchTime = Date.now();

          sprite.texture = plungerTexture;
        }
      } else if (state.phase === 'pullout') {
        /** =========================
         * PULLOUT (~1s)
         * ========================= */
        const progress =
          (Date.now() - state.phaseSwitchTime) / PULLOUT_DURATION;

        const screenBottom = app.screen.height + sprite.height;

        sprite.x = centerX;
        sprite.rotation = 0;

        sprite.y =
          bottomEdge + (screenBottom - bottomEdge) * Math.min(progress, 1);

        /** Keep vortex spinning at normal speed during pullout */
        // spinSpeedOverride stays undefined (normal speed)

        if (progress >= 1) {
          state.phase = 'finished';
          renderer.spinSpeedOverride = undefined;

          app.ticker.remove(animate);

          onFinished();
        }
      }
    };

    app.ticker.add(animate);

    return () => {
      app.ticker.remove(animate);

      if (plungerSpriteRef.current) {
        renderer.particlesContainer.removeChild(plungerSpriteRef.current);
        plungerSpriteRef.current.destroy();
        plungerSpriteRef.current = null;
      }

      animationStateRef.current = null;
      suckerSoundPlayedRef.current = false;

      renderer.spinSpeedOverride = undefined;
    };
  }, [
    renderer,
    enabled,
    plungerTexture,
    plungerSuccessTexture,
    onFinished,
    isMobile,
    plungerSuckerSound,
  ]);
}
