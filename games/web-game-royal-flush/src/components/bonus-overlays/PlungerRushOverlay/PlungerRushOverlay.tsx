import { useEffect, useState } from 'react';

import Image from 'next/image';

import { ASSETS, BONUS_MODE } from '@/lib/constants';

interface PlungerRushOverlayProps {
  onAnimationComplete: () => void;
}

export default function PlungerRushOverlay({
  onAnimationComplete,
}: PlungerRushOverlayProps) {
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(0);
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    // Fade in and scale up to larger size
    const fadeInTimer = setTimeout(() => {
      setOpacity(1);
      setScale(BONUS_MODE.PLUNGER_RUSH_SCALE); // Use configurable scale
    }, 50);

    // Rotation animation
    let rotationTimer: NodeJS.Timeout;
    let rotationDirection = 1;
    let currentRotation = 0;

    const rotateAnimation = () => {
      currentRotation += rotationDirection * 2;
      if (
        Math.abs(currentRotation) >= BONUS_MODE.PLUNGER_RUSH_ROTATION_ANGLE ||
        currentRotation === 0
      ) {
        rotationDirection *= -1;
      }
      setRotation(currentRotation);
      rotationTimer = setTimeout(
        rotateAnimation,
        BONUS_MODE.PLUNGER_RUSH_ROTATION_SPEED,
      );
    };

    const startRotation = setTimeout(() => {
      rotateAnimation();
    }, 300);

    // Fade out and complete
    const fadeOutTimer = setTimeout(() => {
      setOpacity(0);
      setScale(0.8);
    }, BONUS_MODE.PLUNGER_RUSH_DURATION - 500);

    const completeTimer = setTimeout(() => {
      clearTimeout(rotationTimer);
      onAnimationComplete();
    }, BONUS_MODE.PLUNGER_RUSH_DURATION);

    return () => {
      clearTimeout(fadeInTimer);
      clearTimeout(startRotation);
      clearTimeout(fadeOutTimer);
      clearTimeout(completeTimer);
      clearTimeout(rotationTimer);
    };
  }, [onAnimationComplete]);

  return (
    <div className="absolute inset-0 z-50 bottom-[45%] sm:bottom-0 flex items-center justify-center pointer-events-none">
      <div
        className="relative transition-all duration-300 ease-out"
        style={{
          transform: `rotate(${rotation}deg) scale(${scale})`,
          opacity: opacity,
        }}
      >
        <Image
          src={ASSETS.PLUNGER_RUSH}
          alt="Plunger Rush!"
          width={600}
          height={300}
          className="w-[250px] landscape:w-[400px] sm:w-[600px] h-auto"
          priority
        />
      </div>
    </div>
  );
}
