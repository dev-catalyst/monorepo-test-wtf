'use client';

import { useEffect, useRef } from 'react';

import * as PIXI from 'pixi.js';
import { usePixiRenderer } from '@/context/PixiRendererContext';
import { useGameTextures } from '@/hooks/useGameTextures';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { BONUS_MODE, SOUNDS } from '@/lib/constants';

import { useGameAudio } from '../../../hooks/useGameAudio';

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
  isSuccess: boolean;
  currentSpinSpeed: number;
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
  const { plungerTexture, plungerSuccessTexture } = useGameTextures();

  const plungerSpriteRef = useRef<PIXI.Sprite | null>(null);
  const animationStateRef = useRef<PlungerAnimationState | null>(null);
  const hitCenterRef = useRef(false);
  const suckerSoundPlayedRef = useRef(false);

  const { isMobile } = useMobileDetect();

  const plungerSuckerSound = useGameAudio(SOUNDS.TOILET_SUCKER_PLUNGER, {
    volume: 0.7,
    loop: false,
  });

  useEffect(() => {
    if (!renderer || !enabled || !plungerTexture) return;

    const app = renderer.app;
    const centerX = app.screen.width / 2;
    const centerY = app.screen.height / 2;
    const maxRadius = renderer.maxRadius || 200;
    const bottomEdge = centerY + maxRadius * 0.75;
    const winRadius = isMobile ? 70 : 100;
    const minAnimationDuration = 2000;

    // Initialize sprite
    const plungerSize = isMobile
      ? BONUS_MODE.PLUNGER_SIZE_MOBILE
      : BONUS_MODE.PLUNGER_SIZE;
    const plunger = new PIXI.Sprite(plungerTexture);
    plunger.anchor.set(0.5, 0.8);
    plunger.width = plungerSize;
    plunger.height = plungerSize * 2.2;
    plungerSpriteRef.current = plunger;
    renderer.particlesContainer.addChild(plunger);

    // Initialize animation state
    hitCenterRef.current = false;
    suckerSoundPlayedRef.current = false;
    animationStateRef.current = {
      angle: Math.random() * Math.PI * 2,
      flowAngle: Math.random() * Math.PI * 2,
      swingSpeed: 0.02 + Math.random() * 0.01,
      swingAmplitude: maxRadius * (0.35 + Math.random() * 0.15),
      flowWobble: 0.03 + Math.random() * 0.015,
      directionBias: (Math.random() - 0.5) * 0.6,
      baseHeight: plungerSize * 2.2,
      animationStartTime: Date.now(),
      phase: 'approach',
      phaseSwitchTime: 0,
      isSuccess: false,
      currentSpinSpeed: 0.05,
    };

    const animate = () => {
      if (!plungerSpriteRef.current || !animationStateRef.current) return;

      const state = animationStateRef.current;
      const sprite = plungerSpriteRef.current;

      // Phase: APPROACH - Swing toward center
      if (state.phase === 'approach') {
        state.angle += state.swingSpeed;
        state.flowAngle += state.flowWobble;

        const horizontalSwing =
          Math.sin(state.angle) * state.swingAmplitude +
          state.directionBias * state.swingAmplitude * 0.5;
        const wobbleX = Math.sin(state.flowAngle * 1.5) * 10;
        const heightVariationAmount =
          0.275 + Math.sin(state.angle * 0.7) * 0.125;
        const heightVariation =
          Math.sin(state.angle * 1.5) * heightVariationAmount;
        const dynamicHeight = state.baseHeight * (1 + heightVariation);

        const x = centerX + horizontalSwing + wobbleX;
        const y = bottomEdge;

        sprite.x = x;
        sprite.y = y;
        sprite.height = dynamicHeight;
        sprite.rotation =
          Math.sin(state.angle) * 0.18 + Math.sin(state.flowAngle) * 0.08;

        // Slow down water vortex spin
        state.currentSpinSpeed *= BONUS_MODE.PLUNGER_SPIN_SLOWDOWN_RATE;
        if (state.currentSpinSpeed < 0.001) state.currentSpinSpeed = 0;
        renderer.spinSpeedOverride = state.currentSpinSpeed;

        // Calculate top of plunger position (accounting for rotation)
        const rotation = sprite.rotation;
        const topOffsetFromAnchor = dynamicHeight * sprite.anchor.y - 85;
        const topX = x + Math.sin(rotation) * topOffsetFromAnchor;
        const topY = y - Math.cos(rotation) * topOffsetFromAnchor;

        const distanceFromCenter = Math.hypot(topX - centerX, topY - centerY);
        const elapsedTime = Date.now() - state.animationStartTime;

        if (
          distanceFromCenter <= winRadius &&
          elapsedTime >= minAnimationDuration
        ) {
          // Hit center! Switch to PLUNGED phase
          state.phase = 'plunged';
          state.phaseSwitchTime = Date.now();
          state.isSuccess = true;

          // Change to success texture
          if (plungerSuccessTexture) {
            sprite.texture = plungerSuccessTexture;
          }

          // Play plunger sucker sound
          if (!suckerSoundPlayedRef.current) {
            plungerSuckerSound.play();
            suckerSoundPlayedRef.current = true;
          }
        }
      }

      // Phase: PLUNGED - Hold at center with success texture
      else if (state.phase === 'plunged') {
        sprite.x = centerX;
        sprite.y = bottomEdge;
        sprite.rotation = 0;

        // Resume water vortex spin slowly
        if (state.currentSpinSpeed < 0.05) {
          state.currentSpinSpeed += BONUS_MODE.PLUNGER_SPIN_RESUME_SPEED;
        }
        renderer.spinSpeedOverride = state.currentSpinSpeed;

        // Check if sucker duration elapsed
        if (
          Date.now() - state.phaseSwitchTime >=
          BONUS_MODE.PLUNGER_SUCKER_DURATION
        ) {
          state.phase = 'pullout';
          state.phaseSwitchTime = Date.now();

          // Change back to normal plunger texture
          if (plungerTexture) {
            sprite.texture = plungerTexture;
          }
        }
      }

      // Phase: PULLOUT - Pull plunger down off screen
      else if (state.phase === 'pullout') {
        const pulloutProgress =
          (Date.now() - state.phaseSwitchTime) /
          BONUS_MODE.PLUNGER_PULLOUT_DURATION;

        sprite.x = centerX;
        sprite.rotation = 0;

        // Animate Y moving down off screen
        const screenBottom = app.screen.height + sprite.height;
        const startY = bottomEdge;
        const endY = screenBottom;
        sprite.y = startY + (endY - startY) * Math.min(pulloutProgress, 1);

        if (pulloutProgress >= 1) {
          hitCenterRef.current = true;
          state.phase = 'finished';
          renderer.spinSpeedOverride = undefined;

          onFinished();
          app.ticker.remove(animate);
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
      hitCenterRef.current = false;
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
