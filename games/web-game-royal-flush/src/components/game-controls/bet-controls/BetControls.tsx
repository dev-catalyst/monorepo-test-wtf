import { useEffect, useRef, useState } from 'react';

import Image from 'next/image';

import SVGIcon from '@/components/svg-icon';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { ASSETS, GAME_SETTINGS } from '@/lib/constants';
import {
  FlushBonusType,
  selectActiveBonusRound,
  selectCanPlaceBet,
  useFlushStore,
} from '@/store/useRoyalFlushStore';

import { useGameStore } from '@wtfstudios/game-ui';

import styles from './BetControls.module.css';

interface BetControlsProps {
  onBetClick: (betAmount: number) => void;
  onAutoplayClick: () => void;
}

type BonusImageConfig = {
  src: string;
  alt: string;
};

const BONUS_IMAGE_MAP: Record<
  Exclude<FlushBonusType, 'none'>,
  BonusImageConfig
> = {
  poo: { src: ASSETS.TURD_TIME, alt: 'TURD_TIME' },
  pee: { src: ASSETS.WEEE_BONUS, alt: 'WEEE_BONUS' },
  phone: { src: ASSETS.BOOTY_CALL, alt: 'BOOTY_CALL' },
  plunger: { src: ASSETS.PLUNGER_RUSH, alt: 'PLUNGER_RUSH' },
};

export default function BetControls({
  onBetClick,
  onAutoplayClick,
}: BetControlsProps) {
  const { betAmount, setBetAmount, isAuto, autoRemaining } = useFlushStore();
  const { balance } = useGameStore();
  const { isMobile } = useMobileDetect();

  const [showBetFeedback, setShowBetFeedback] = useState(false);
  const hideTimeoutRef = useRef<number | null>(null);

  const FADE_DURATION = 12000;

  const showBetAmountFeedback = () => {
    // Clear any existing hide timeout
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }

    // Show feedback (restarts CSS animation if already visible)
    setShowBetFeedback(false);
    setTimeout(() => {
      setShowBetFeedback(true);

      // Schedule hide after fade completes
      hideTimeoutRef.current = window.setTimeout(() => {
        setShowBetFeedback(false);
        hideTimeoutRef.current = null;
      }, FADE_DURATION);
    }, 0);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  const decrementBet = () => {
    setBetAmount(
      Math.max(GAME_SETTINGS.MIN_BET, betAmount - GAME_SETTINGS.BET_INCREMENT),
    );
    showBetAmountFeedback();
  };

  const incrementBet = () => {
    // Guard against null/undefined balance
    if (balance == null) return;

    const newAmount = Math.min(
      balance,
      GAME_SETTINGS.MAX_BET,
      betAmount + GAME_SETTINGS.BET_INCREMENT,
    );
    // Ensure we don't go below minimum
    setBetAmount(Math.max(GAME_SETTINGS.MIN_BET, newAmount));
    showBetAmountFeedback();
  };

  const setMaxBet = () => {
    // Guard against null/undefined balance
    if (balance == null) return;

    const maxBet = Math.min(balance, GAME_SETTINGS.MAX_BET);
    // Ensure we don't go below minimum
    setBetAmount(Math.max(GAME_SETTINGS.MIN_BET, maxBet));
    showBetAmountFeedback();
  };

  const canBet = useFlushStore(selectCanPlaceBet);
  const activeBonus = useFlushStore(selectActiveBonusRound);

  const disabled = !canBet;

  const bonusImage =
    activeBonus && activeBonus.bonusType !== 'none'
      ? BONUS_IMAGE_MAP[activeBonus.bonusType]
      : undefined;

  return (
    <div className={styles.container}>
      <button
        disabled={disabled}
        onClick={decrementBet}
        className={styles.circleButton}
      >
        <SVGIcon name="minsIcon" />
      </button>

      {isMobile && (
        <>
          <button
            disabled={disabled}
            onClick={incrementBet}
            className={styles.circleButton}
          >
            <SVGIcon name="plusIcon" customClass={styles.plusIcon} />
          </button>
          <button
            disabled={disabled}
            onClick={setMaxBet}
            className={styles.maxButton}
          >
            MAX
          </button>
        </>
      )}

      <div className={styles.betContainer}>
        <div className={styles.mainButtonOuter}>
          <div
            className={`${styles.mainButtonWrapper} ${
              disabled ? styles.disabledBorder : ''
            }`}
          >
            <button
              onClick={() => onBetClick(betAmount)}
              disabled={disabled}
              className={`${styles.mainButton} ${isAuto ? styles.mainButtonAuto : ''}`}
            >
              <span> {isAuto ? 'Stop' : ''}</span>
              <span> {isAuto ? autoRemaining : ''}</span>

              {showBetFeedback && !isAuto && (
                <div className={styles.betAmountFeedback}>
                  ${betAmount.toFixed(2)}
                </div>
              )}
            </button>
          </div>
        </div>

        <button
          disabled={disabled}
          onClick={onAutoplayClick}
          className={`${styles.autoplayButton} ${
            disabled ? styles.autoplayDisabled : ''
          }`}
        >
          <div className={styles.autoplayInner}>
            <SVGIcon name="playIcon" customClass={styles.playIcon} />
            <span className={styles.autoplayText}>Autoplay</span>
          </div>
        </button>

        {disabled && bonusImage && (
          <Image
            src={bonusImage.src}
            alt={bonusImage.alt}
            width={112}
            height={42}
            className={styles.bonusImage}
          />
        )}
      </div>

      {!isMobile && (
        <>
          <button
            disabled={disabled}
            onClick={incrementBet}
            className={styles.circleButton}
          >
            <SVGIcon name="plusIcon" customClass={styles.plusIcon} />
          </button>
          <button
            disabled={disabled}
            onClick={setMaxBet}
            className={styles.maxButton}
          >
            MAX
          </button>
        </>
      )}
    </div>
  );
}
