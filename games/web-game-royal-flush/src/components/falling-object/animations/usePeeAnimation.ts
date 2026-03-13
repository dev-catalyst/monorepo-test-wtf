'use client';

import { useEffect, useRef } from 'react';

import * as PIXI from 'pixi.js';
import { usePixiRenderer } from '@/context/PixiRendererContext';
import { useGameTextures } from '@/hooks/useGameTextures';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { BONUS_MODE } from '@/lib/constants';

interface UsePeeStreamAnimationProps {
  enabled: boolean;
  onFinished: () => void;
}

interface PeeAnimationState {
  angle: number;
  flowAngle: number;
  swingSpeed: number;
  swingAmplitude: number;
  flowWobble: number;
  directionBias: number;
  baseHeight: number;
  animationStartTime: number;
}

export function usePeeStreamAnimation({
  enabled,
  onFinished,
}: UsePeeStreamAnimationProps) {
  const renderer = usePixiRenderer();
  const { peeStreamTextures } = useGameTextures();
  const { isMobile } = useMobileDetect();

  const peeStreamRef = useRef<PIXI.Sprite | null>(null);
  const animationStateRef = useRef<PeeAnimationState | null>(null);
  const tickerRef = useRef<(() => void) | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!renderer || !enabled || peeStreamTextures.length === 0) return;

    const app = renderer.app;

    const centerX = app.screen.width / 2;
    const centerY = app.screen.height / 2;
    const maxRadius = renderer.maxRadius || 200;
    const bottomEdge = centerY + maxRadius * 0.75;

    const winRadius = isMobile ? 70 : 100;
    const minAnimationDuration = 2000;

    finishedRef.current = false;

    /** Create sprite */
    const size = isMobile
      ? BONUS_MODE.PEE_STREAM_SIZE_MOBILE
      : BONUS_MODE.PEE_STREAM_SIZE;

    const stream = new PIXI.Sprite(peeStreamTextures[0]);

    stream.anchor.set(0.5, 0.8);
    stream.width = size;
    stream.height = size * 2.2;

    renderer.particlesContainer.addChild(stream);
    peeStreamRef.current = stream;

    /** Init animation state */
    animationStateRef.current = {
      angle: Math.random() * Math.PI * 2,
      flowAngle: Math.random() * Math.PI * 2,
      swingSpeed: 0.02 + Math.random() * 0.01,
      swingAmplitude: maxRadius * (0.35 + Math.random() * 0.15),
      flowWobble: 0.03 + Math.random() * 0.015,
      directionBias: (Math.random() - 0.5) * 0.6,
      baseHeight: stream.height,
      animationStartTime: Date.now(),
    };

    const animate = () => {
      const stream = peeStreamRef.current;
      const state = animationStateRef.current;

      if (!stream || !state || finishedRef.current) return;

      state.angle += state.swingSpeed;
      state.flowAngle += state.flowWobble;

      const heightVariationAmount = 0.275 + Math.sin(state.angle * 0.7) * 0.125;

      const dynamicHeight =
        state.baseHeight *
        (1 + Math.sin(state.angle * 1.5) * heightVariationAmount);

      const horizontalSwing =
        Math.sin(state.angle) * state.swingAmplitude +
        state.directionBias * state.swingAmplitude * 0.5;

      const wobbleX = Math.sin(state.flowAngle * 1.5) * 10;

      const x = centerX + horizontalSwing + wobbleX;
      const y = bottomEdge;

      stream.x = x;
      stream.y = y;
      stream.height = dynamicHeight;

      stream.rotation =
        Math.sin(state.angle) * 0.18 + Math.sin(state.flowAngle) * 0.08;

      /** Frame animation */
      const frameIndex =
        Math.floor(Date.now() / BONUS_MODE.PEE_STREAM_FRAME_DURATION) % 3;

      stream.texture = peeStreamTextures[frameIndex];

      /** Hit detection */
      const topOffset = dynamicHeight * stream.anchor.y - 85;

      const topX = x + Math.sin(stream.rotation) * topOffset;
      const topY = y - Math.cos(stream.rotation) * topOffset;

      const distance = Math.hypot(topX - centerX, topY - centerY);
      const elapsed = Date.now() - state.animationStartTime;

      if (distance <= winRadius && elapsed >= minAnimationDuration) {
        finishedRef.current = true;

        cleanup();

        onFinished();
      }
    };

    tickerRef.current = animate;
    app.ticker.add(animate);

    const cleanup = () => {
      if (tickerRef.current) {
        app.ticker.remove(tickerRef.current);
        tickerRef.current = null;
      }

      if (peeStreamRef.current) {
        renderer.particlesContainer.removeChild(peeStreamRef.current);
        peeStreamRef.current.destroy();
        peeStreamRef.current = null;
      }

      animationStateRef.current = null;
    };

    return cleanup;
  }, [renderer, enabled, peeStreamTextures, isMobile, onFinished]);

  /** Stop animation immediately if disabled */
  useEffect(() => {
    if (!enabled && peeStreamRef.current) {
      const sprite = peeStreamRef.current;

      if (renderer) {
        renderer.particlesContainer.removeChild(sprite);
      }

      sprite.destroy();
      peeStreamRef.current = null;

      animationStateRef.current = null;
      finishedRef.current = true;

      if (tickerRef.current && renderer) {
        renderer.app.ticker.remove(tickerRef.current);
        tickerRef.current = null;
      }
    }
  }, [enabled, renderer]);
}
