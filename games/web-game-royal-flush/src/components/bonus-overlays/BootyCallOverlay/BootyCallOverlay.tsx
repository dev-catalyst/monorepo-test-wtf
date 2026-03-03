import { useEffect, useRef, useState } from 'react';

import Image from 'next/image';

import { ASSETS, BONUS_MODE } from '@/lib/constants';

import styles from './BootyCallOverlay.module.css';

interface BootyCallOverlayProps {
  onAnimationComplete: () => void;
}

export default function BootyCallOverlay({
  onAnimationComplete,
}: BootyCallOverlayProps) {
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(0);
  const [opacity, setOpacity] = useState(0);
  const isVibratingRef = useRef(false);

  useEffect(() => {
    const fadeInTimer = setTimeout(() => {
      setOpacity(1);
      setScale(BONUS_MODE.BOOTY_CALL_SCALE);
      isVibratingRef.current = true;
    }, 50);

    let vibrationTimer: NodeJS.Timeout;
    let vibrationDirection = 1;
    let currentRotation = 0;

    const vibrateAnimation = () => {
      if (!isVibratingRef.current) return;

      currentRotation += vibrationDirection * 3;
      if (
        Math.abs(currentRotation) >= BONUS_MODE.BOOTY_CALL_VIBRATE_ANGLE ||
        currentRotation === 0
      ) {
        vibrationDirection *= -1;
      }

      setRotation(currentRotation);

      vibrationTimer = setTimeout(
        vibrateAnimation,
        BONUS_MODE.BOOTY_CALL_VIBRATE_SPEED,
      );
    };

    const startVibration = setTimeout(() => {
      vibrateAnimation();
    }, 300);

    const pauseVibration = setTimeout(() => {
      isVibratingRef.current = false;
      setRotation(0);
    }, 1200);

    const resumeVibration = setTimeout(() => {
      isVibratingRef.current = true;
      vibrateAnimation();
    }, 1200 + BONUS_MODE.BOOTY_CALL_VIBRATE_PAUSE);

    const fadeOutTimer = setTimeout(() => {
      setOpacity(0);
      setScale(0.8);
      isVibratingRef.current = false;
    }, BONUS_MODE.BOOTY_CALL_DURATION - 500);

    const completeTimer = setTimeout(() => {
      clearTimeout(vibrationTimer);
      onAnimationComplete();
    }, BONUS_MODE.BOOTY_CALL_DURATION);

    return () => {
      clearTimeout(fadeInTimer);
      clearTimeout(startVibration);
      clearTimeout(pauseVibration);
      clearTimeout(resumeVibration);
      clearTimeout(fadeOutTimer);
      clearTimeout(completeTimer);
      clearTimeout(vibrationTimer);
    };
  }, [onAnimationComplete]);

  return (
    <div className={styles.overlay}>
      <div
        className={styles.phoneWrapper}
        style={{
          transform: `rotate(${rotation}deg) scale(${scale})`,
          opacity: opacity,
        }}
      >
        <Image
          src={ASSETS.BOOTY_CALL}
          alt="Booty Call!"
          width={600}
          height={300}
          className={styles.phoneImage}
          priority
        />
      </div>
    </div>
  );
}
