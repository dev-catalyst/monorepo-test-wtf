import { useMemo } from 'react';

import Image from 'next/image';

import SVGIcon from '@/components/svg-icon';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { ASSETS } from '@/lib/constants';
import { FlushBonusType, useFlushStore } from '@/store/useRoyalFlushStore';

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
  const { rounds, betAmount, setBetAmount, isAuto } = useFlushStore();
  const { balance } = useGameStore();
  const { isMobile } = useMobileDetect();

  const decrementBet = () => {
    setBetAmount(Math.max(0.5, betAmount - 0.5));
  };

  const incrementBet = () => {
    setBetAmount(Math.min(Math.min(balance ?? 0, 100), betAmount + 0.5));
  };

  const hasActiveOrCompletedBonus = useMemo(
    () =>
      Object.values(rounds).find(
        (round) =>
          round.status === 'bonus' ||
          (round.status === 'completed' && round.bonusType !== 'none'),
      ),
    [rounds],
  );

  const disabled = !!hasActiveOrCompletedBonus;

  const bonusImage =
    !hasActiveOrCompletedBonus || hasActiveOrCompletedBonus.bonusType === 'none'
      ? null
      : BONUS_IMAGE_MAP[hasActiveOrCompletedBonus?.bonusType];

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
        <button
          disabled={disabled}
          onClick={incrementBet}
          className={styles.circleButton}
        >
          <SVGIcon name="plusIcon" customClass={styles.plusIcon} />
        </button>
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
              {isAuto ? 'Stop' : ''}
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
        <button
          disabled={disabled}
          onClick={incrementBet}
          className={styles.circleButton}
        >
          <SVGIcon name="plusIcon" customClass={styles.plusIcon} />
        </button>
      )}
    </div>
  );
}
