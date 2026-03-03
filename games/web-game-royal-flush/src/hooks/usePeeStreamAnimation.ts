import { useEffect, useRef } from 'react';

import * as PIXI from 'pixi.js';
import { BONUS_MODE, RiskLevel } from '@/lib/constants';
import { generateVisualOutcome } from '@/lib/gameLogic';

interface UsePeeStreamAnimationProps {
  isPeeMode: boolean;
  isReady: boolean;
  peeStreamTextures: PIXI.Texture[];
  currentRisk: RiskLevel;
  betAmount: number;
  isMobile: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  renderer: any; // PixiGameRenderer
  onPeeFinished?: (outcome: number, betAmount: number) => void;
}

export function usePeeStreamAnimation({
  isPeeMode,
  isReady,
  peeStreamTextures,
  currentRisk,
  betAmount,
  isMobile,
  renderer,
  onPeeFinished,
}: UsePeeStreamAnimationProps) {
  const peeHitCenterRef = useRef(false);
  const peeResultRef = useRef<{ outcome: number; betAmount: number } | null>(
    null,
  );
  const peeStreamRef = useRef<PIXI.Sprite | null>(null);
  const peeAnimationRef = useRef<NodeJS.Timeout | null>(null);
  const peeDebugLineRef = useRef<PIXI.Graphics | null>(null);

  useEffect(() => {
    if (!isPeeMode || !isReady || peeStreamTextures.length === 0 || !renderer)
      return;

    // Reset PEE state for new stream
    peeHitCenterRef.current = false;
    peeResultRef.current = null;

    // Create stream sprite
    const streamSize = isMobile
      ? BONUS_MODE.PEE_STREAM_SIZE_MOBILE
      : BONUS_MODE.PEE_STREAM_SIZE;
    const stream = new PIXI.Sprite(peeStreamTextures[0]);
    stream.anchor.set(0.5, 0.8);
    stream.width = streamSize;
    stream.height = streamSize * 2.2;

    peeStreamRef.current = stream;
    renderer.particlesContainer.addChild(stream);

    const centerX = renderer.centerX;
    const centerY = renderer.centerY;
    const bottomEdge = centerY + renderer.maxRadius * 0.75;

    // Random movement parameters
    let angle = Math.random() * Math.PI * 2;
    let flowAngle = Math.random() * Math.PI * 2;
    const swingSpeed = 0.045 + Math.random() * 0.015;
    const swingAmplitude = renderer.maxRadius * (0.35 + Math.random() * 0.15);
    const flowWobble = 0.07 + Math.random() * 0.03;
    const directionBias = (Math.random() - 0.5) * 0.6;

    let frameIndex = 0;
    const baseHeight = streamSize * 2.2;
    const minAnimationDuration = 2000 + Math.random() * 1000;
    const animationStartTime = Date.now();
    const winRadius = isMobile ? 70 : 100;

    const animateStream = () => {
      if (!peeStreamRef.current || !renderer) return;

      angle += swingSpeed;
      flowAngle += flowWobble;

      const horizontalSwing =
        Math.sin(angle) * swingAmplitude + directionBias * swingAmplitude * 0.5;
      const wobbleX = Math.sin(flowAngle * 3) * 20;
      const heightVariationAmount = 0.275 + Math.sin(angle * 0.7) * 0.125;
      const heightVariation = Math.sin(angle * 1.5) * heightVariationAmount;
      const dynamicHeight = baseHeight * (1 + heightVariation);

      const x = centerX + horizontalSwing + wobbleX;
      const y = bottomEdge;

      stream.x = x;
      stream.y = y;
      stream.height = dynamicHeight;
      stream.rotation = Math.sin(angle) * 0.25 + Math.sin(flowAngle) * 0.12;

      frameIndex =
        Math.floor(Date.now() / BONUS_MODE.PEE_STREAM_FRAME_DURATION) % 3;
      stream.texture = peeStreamTextures[frameIndex];

      const rotation = stream.rotation;
      const topOffsetFromAnchor = dynamicHeight * stream.anchor.y - 85;
      const topX = x + Math.sin(rotation) * topOffsetFromAnchor;
      const topY = y - Math.cos(rotation) * topOffsetFromAnchor;

      const distanceFromCenter = Math.sqrt(
        Math.pow(topX - centerX, 2) + Math.pow(topY - centerY, 2),
      );

      const elapsedTime = Date.now() - animationStartTime;

      if (
        distanceFromCenter <= winRadius &&
        elapsedTime >= minAnimationDuration
      ) {
        const outcome = generateVisualOutcome(currentRisk);
        peeResultRef.current = { outcome, betAmount };
        peeHitCenterRef.current = true;

        if (onPeeFinished && peeResultRef.current) {
          onPeeFinished(
            peeResultRef.current.outcome,
            peeResultRef.current.betAmount,
          );
        }

        // Clean up
        if (peeDebugLineRef.current && renderer) {
          renderer.particlesContainer.removeChild(peeDebugLineRef.current);
          peeDebugLineRef.current.destroy();
          peeDebugLineRef.current = null;
        }

        if (peeStreamRef.current && renderer) {
          renderer.particlesContainer.removeChild(peeStreamRef.current);
          peeStreamRef.current.destroy();
          peeStreamRef.current = null;
        }

        if (peeAnimationRef.current) {
          clearTimeout(peeAnimationRef.current);
          peeAnimationRef.current = null;
        }
      } else {
        peeAnimationRef.current = setTimeout(animateStream, 16);
      }
    };

    animateStream();

    return () => {
      if (peeAnimationRef.current) {
        clearTimeout(peeAnimationRef.current);
        peeAnimationRef.current = null;
      }
      if (peeDebugLineRef.current && renderer) {
        renderer.particlesContainer.removeChild(peeDebugLineRef.current);
        peeDebugLineRef.current.destroy();
        peeDebugLineRef.current = null;
      }
      if (peeStreamRef.current && renderer) {
        renderer.particlesContainer.removeChild(peeStreamRef.current);
        peeStreamRef.current.destroy();
        peeStreamRef.current = null;
      }
      peeHitCenterRef.current = false;
    };
  }, [
    isPeeMode,
    isReady,
    peeStreamTextures,
    currentRisk,
    betAmount,
    isMobile,
    renderer,
    onPeeFinished,
  ]);

  return {
    peeHitCenterRef,
    peeResultRef,
  };
}
