import { useEffect } from 'react';

import { getMultiplierColor } from '@/lib/gameLogic';
import { FlushBonusType } from '@/store/useRoyalFlushStore';

import styles from './WinnerDisplay.module.css';

interface WinnerDisplayProps {
  multiplier: number;
  winAmount: number;
  bonusType: FlushBonusType;
}

export default function WinnerDisplay({
  multiplier,
  winAmount,
  bonusType,
}: WinnerDisplayProps) {
  useEffect(() => {
    console.log('WinnerDisplay rendered:', {
      multiplier,
      winAmount,
      bonusType,
    });
  }, [multiplier, winAmount, bonusType]);

  // Use the same color logic as multiplier number based on risk level
  const color = getMultiplierColor(multiplier);

  return (
    <div className={styles.wrapper}>
      {/* Outer glow */}
      <div
        className={styles.outerGlow}
        style={{
          backgroundColor: color,
        }}
      />
      {/* Circular background container */}
      <div
        className={styles.circleContainer}
        style={{
          borderColor: color,
          //   boxShadow: `0 0 30px ${color}40`,
        }}
      >
        {/* Colored overlay */}
        <div
          className={styles.coloredOverlay}
          style={{ backgroundColor: color }}
        />
        {/* Content */}
        <div className={styles.content}>
          <div className={styles.winnerText}>WINNER</div>
          <div
            className={styles.multiplierText}
            style={{
              color,
            }}
          >
            {multiplier.toFixed(1)}x
          </div>
          <div className={styles.amountText}>${winAmount.toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
}
