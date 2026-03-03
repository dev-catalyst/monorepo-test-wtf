// FallingObject.tsx
import { useEffect, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { usePixiRenderer } from '@/context/PixiRendererContext';
import { useGameAudio } from '@/hooks/useGameAudio';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { BONUS_MODE, COLORS, GAME_SETTINGS, SOUNDS } from '@/lib/constants';
import { PixiFloater, PixiParticle } from '@/lib/pixiTypes';

interface FallingObjectProps {
  roundId: string;
  betAmount: number;
  isPoo?: boolean;
  isPhone?: boolean;
  onArrive?: () => void;
}

export function FallingObject({
  betAmount,
  isPoo,
  isPhone,
  onArrive,
}: FallingObjectProps) {
  const { isMobile } = useMobileDetect();
  const assets = useAssets();
  const renderer = usePixiRenderer(); // provides PixiGameRenderer + app
  const hitSound = useGameAudio(SOUNDS.HIT_SOUND, { volume: 0.7, loop: false });

  // Pick a random flushing item texture once on mount
  const textureRef = useRef(
    assets.flushingItems[
      Math.floor(Math.random() * assets.flushingItems.length)
    ],
  );

  useEffect(() => {
    if (!renderer) return;

    const { width, height } = renderer.app.screen;
    const multiplier = isMobile
      ? GAME_SETTINGS.BOWL_RADIUS_MULTIPLIER_MOBILE
      : GAME_SETTINGS.BOWL_RADIUS_MULTIPLIER;
    const maxRadius = Math.min(width, height) * multiplier;

    // ── from GameCanvasPixi.tsx lines 389–412 ──
    const customSize = isPoo
      ? isMobile
        ? BONUS_MODE.POO_SIZE_MOBILE
        : BONUS_MODE.POO_SIZE
      : isPhone
        ? isMobile
          ? BONUS_MODE.PHONE_SIZE_MOBILE
          : BONUS_MODE.PHONE_SIZE
        : undefined;

    const floater = new PixiFloater(
      0,
      betAmount,
      maxRadius,
      textureRef.current,
      isMobile,
      isMobile,
      customSize,
      isPoo,
      isPhone,
    );
    renderer.itemsContainer.addChild(floater.sprite);

    // ── from GameCanvasPixi.tsx lines 813–871 (items loop) ──
    const tick = () => {
      const centerX = renderer.app.screen.width / 2;
      const centerY = renderer.app.screen.height / 2;

      floater.update(centerX, centerY);

      if (floater.finished) {
        if (!isPoo && !isPhone) {
          hitSound.play();
        }

        // particle burst
        if (renderer.particleTexture) {
          const color = parseInt(COLORS.medium.replace('#', ''), 16);
          for (let j = 0; j < 15; j++) {
            const particle = new PixiParticle(
              centerX,
              centerY,
              color,
              renderer.particleTexture,
            );
            renderer.particlesContainer.addChild(particle.sprite);
            // particles self-manage via their own tick
          }
        }

        renderer.itemsContainer.removeChild(floater.sprite);
        floater.destroy();
        renderer.app.ticker.remove(tick);
        onArrive?.();
      }
    };

    renderer.app.ticker.add(tick);
    return () => {
      renderer.app.ticker.remove(tick);
      renderer.itemsContainer.removeChild(floater.sprite);
      floater.destroy();
    };
  }, [renderer, betAmount, isMobile, isPoo, isPhone, onArrive, hitSound]);

  return null;
}
