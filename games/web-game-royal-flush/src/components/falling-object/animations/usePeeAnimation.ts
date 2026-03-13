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

export function usePeeStreamAnimation({
  enabled,
  onFinished,
}: UsePeeStreamAnimationProps) {
  const renderer = usePixiRenderer();
  const { peeStreamTextures } = useGameTextures();
  const { isMobile } = useMobileDetect();
  const peeStreamRef = useRef<PIXI.Sprite | null>(null);
  const peeAnimationStateRef = useRef<any>(null);
  const peeHitCenterRef = useRef(false);

  useEffect(() => {
    if (!renderer || !enabled || peeStreamTextures.length === 0) return;

    const app = renderer.app;
    const centerX = app.screen.width / 2;
    const centerY = app.screen.height / 2;
    const maxRadius = renderer.maxRadius || 200;
    const bottomEdge = centerY + maxRadius * 0.75;
    const winRadius = isMobile ? 70 : 100;
    const minAnimationDuration = 2000;

    // Initialize sprite
    const size = isMobile
      ? BONUS_MODE.PEE_STREAM_SIZE_MOBILE
      : BONUS_MODE.PEE_STREAM_SIZE;
    const stream = new PIXI.Sprite(peeStreamTextures[0]);
    stream.anchor.set(0.5, 0.8);
    stream.width = size;
    stream.height = size * 2.2;
    peeStreamRef.current = stream;
    renderer.particlesContainer.addChild(stream);

    // Initialize animation state
    peeAnimationStateRef.current = {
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
      if (
        !peeStreamRef.current ||
        !peeAnimationStateRef.current ||
        peeHitCenterRef.current
      )
        return;

      const state = peeAnimationStateRef.current;
      state.angle += state.swingSpeed;
      state.flowAngle += state.flowWobble;

      // Legacy height variation
      const heightVariationAmount = 0.275 + Math.sin(state.angle * 0.7) * 0.125;
      const heightVariation =
        Math.sin(state.angle * 1.5) * heightVariationAmount;
      const dynamicHeight = state.baseHeight * (1 + heightVariation);

      // Horizontal swing
      const horizontalSwing =
        Math.sin(state.angle) * state.swingAmplitude +
        state.directionBias * state.swingAmplitude * 0.5;
      const wobbleX = Math.sin(state.flowAngle * 1.5) * 10;

      const x = centerX + horizontalSwing + wobbleX;
      const y = bottomEdge;

      // Update sprite
      const stream = peeStreamRef.current;
      stream.x = x;
      stream.y = y;
      stream.height = dynamicHeight;
      stream.rotation =
        Math.sin(state.angle) * 0.18 + Math.sin(state.flowAngle) * 0.08;

      // Animate frame
      const frameIndex =
        Math.floor(Date.now() / BONUS_MODE.PEE_STREAM_FRAME_DURATION) % 3;
      stream.texture = peeStreamTextures[frameIndex];

      // Top position for hit check
      const topOffsetFromAnchor = dynamicHeight * stream.anchor.y - 85;
      const topX = x + Math.sin(stream.rotation) * topOffsetFromAnchor;
      const topY = y - Math.cos(stream.rotation) * topOffsetFromAnchor;

      const distanceFromCenter = Math.hypot(topX - centerX, topY - centerY);
      const elapsedTime = Date.now() - state.animationStartTime;

      if (
        distanceFromCenter <= winRadius &&
        elapsedTime >= minAnimationDuration
      ) {
        peeHitCenterRef.current = true;

        // Notify parent
        onFinished();

        if (peeStreamRef.current) {
          renderer.particlesContainer.removeChild(peeStreamRef.current);
          peeStreamRef.current.destroy();
          peeStreamRef.current = null;
        }
        peeAnimationStateRef.current = null;
        app.ticker.remove(animate);
      }
    };

    app.ticker.add(animate);

    return () => {
      app.ticker.remove(animate);
      if (peeStreamRef.current) {
        renderer.particlesContainer.removeChild(peeStreamRef.current);
        peeStreamRef.current.destroy();
        peeStreamRef.current = null;
      }

      peeAnimationStateRef.current = null;
      peeHitCenterRef.current = false;
    };
  }, [renderer, enabled, peeStreamTextures, onFinished, isMobile]);
}
