import { useEffect, useRef } from 'react';

import SVGIcon from '@/components/svg-icon';
import { selectCanPlaceBet, useLadyboyStore } from '@/store/useLadyboyStore';

import { useMobileDetect } from '@wtfstudios/game-ui';

import styles from './BetControls.module.css';

interface BetControlsProps {
  onBetClick: (betAmount: number) => void;
  onAutoplayClick: () => void;
  onCashOut: () => void;
}

export default function BetControls({
  onBetClick,
  onAutoplayClick,
  onCashOut,
}: BetControlsProps) {
  const {
    betAmount,
    isAuto,
    autoRemaining,
    isGameInProgress,
    currentWinAmount,
  } = useLadyboyStore();

  const { isMobile } = useMobileDetect();

  const hideTimeoutRef = useRef<number | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  const canBet = useLadyboyStore(selectCanPlaceBet);
  const disabled = !canBet;

  // Determine button text based on game state
  const getButtonText = () => {
    if (isAuto) return 'Stop';
    if (isGameInProgress) return 'GO';
    return 'PLAY';
  };

  return (
    <div className={styles.container}>
      {/* Show cash out button during game */}
      {isGameInProgress && currentWinAmount > 0 && (
        <div
          className={`${styles.cashOutContainer} ${disabled || isAuto ? 'disabled' : ''}`}
        >
          <button
            className={styles.cashOutButton}
            onClick={onCashOut}
            disabled={disabled || isAuto}
          >
            <span>CASH OUT</span>
            <span className={styles.amount}>
              ${currentWinAmount.toFixed(2)}
            </span>
          </button>
        </div>
      )}
      <div className={styles.betContainer}>
        <div className={styles.mainButtonOuter}>
          <div
            className={`${styles.mainButtonWrapper} ${
              disabled ? styles.disabledBorder : ''
            }`}
          >
            <button
              onClick={() => {
                console.log(
                  '[BetControls] Button clicked, calling onBetClick with betAmount:',
                  betAmount,
                );
                onBetClick(betAmount);
              }}
              disabled={disabled}
              className={`${styles.mainButton} ${isAuto ? styles.mainButtonAuto : ''}`}
            >
              <span> {getButtonText()}</span>
              <span> {isAuto ? autoRemaining : ''}</span>

              {/* {!isAuto && (
                <div className={styles.betAmountFeedback}>
                  ${betAmount.toFixed(2)}
                </div>
              )} */}
            </button>
          </div>
        </div>

        {!isMobile && (
          <button
            disabled={disabled || isGameInProgress}
            onClick={onAutoplayClick}
            className={`${styles.autoplayButton} ${
              disabled || isGameInProgress ? 'disabled' : ''
            }`}
          >
            <div className={styles.autoplayInner}>
              <SVGIcon name="playIcon" customClass={styles.playIcon} />
              <span className={styles.autoplayText}>Autoplay</span>
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
