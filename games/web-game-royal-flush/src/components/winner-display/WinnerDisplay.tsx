import { getMultiplierColor } from '@/lib/gameLogic';

import styles from './WinnerDisplay.module.css';

interface WinnerDisplayProps {
  multiplier: number;
  winAmount: number;
}

export default function WinnerDisplay({
  multiplier,
  winAmount,
}: WinnerDisplayProps) {
  const color = getMultiplierColor(multiplier);

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.circleContainer}
        style={{
          borderColor: color,
        }}
      >
        <div
          className={styles.coloredOverlay}
          style={{ backgroundColor: color }}
        />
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
