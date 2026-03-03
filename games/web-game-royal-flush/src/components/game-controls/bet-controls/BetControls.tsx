import Image from 'next/image';

import SVGIcon from '@/components/svg-icon';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { ASSETS } from '@/lib/constants';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import { useGameStore } from '@wtfstudios/game-ui';

import styles from './BetControls.module.css';

interface BetControlsProps {
  onBetClick: () => void;
  onAutoplayClick: () => void;
  disabled?: boolean;
  isPooMode?: boolean;
  isPeeMode?: boolean;
  isPhoneMode?: boolean;
  isPlungerMode?: boolean;
}

export default function BetControls({
  onBetClick,
  onAutoplayClick,
  disabled = false,
  isPooMode = false,
  isPeeMode = false,
  isPhoneMode = false,
  isPlungerMode = false,
}: BetControlsProps) {
  const balance = useGameStore((s) => s.balance);
  const betAmount = useFlushStore((s) => s.betAmount);
  const onBetChange = useFlushStore((s) => s.setBetAmount);
  const isAuto = useFlushStore((s) => s.isAuto);

  const { isMobile } = useMobileDetect();

  const decrementBet = () => {
    onBetChange(Math.max(0.5, betAmount - 0.5));
  };

  const incrementBet = () => {
    onBetChange(Math.min(Math.min(balance ?? 0, 100), betAmount + 0.5));
  };

  return (
    <div className={styles.container}>
      {/* Minus Button */}
      <button
        disabled={disabled}
        onClick={decrementBet}
        className={styles.circleButton}
      >
        <SVGIcon name="minsIcon" />
      </button>

      {/* Plus Button Mobile */}
      {isMobile && (
        <button
          disabled={disabled}
          onClick={incrementBet}
          className={styles.circleButton}
        >
          <SVGIcon name="plusIcon" customClass={styles.plusIcon} />
        </button>
      )}

      {/* Bet Button and Autoplay Container */}
      <div className={styles.betContainer}>
        {/* Main Bet Button */}
        <div className={styles.mainButtonOuter}>
          <div
            className={`${styles.mainButtonWrapper} ${
              disabled ? styles.disabledBorder : ''
            }`}
          >
            {/* Green button with bevel effect */}
            <button
              onClick={onBetClick}
              disabled={disabled}
              className={styles.mainButton}
            >
              {isAuto ? 'Stop' : ''}
            </button>
          </div>
        </div>

        {/* Autoplay Button */}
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

        {disabled && isPooMode && (
          <Image
            src={ASSETS.TURD_TIME}
            alt="TURD_TIME"
            width={112}
            height={42}
            className={styles.bonusImage}
            style={{ bottom: '8px' }}
          />
        )}

        {disabled && isPeeMode && (
          <Image
            src={ASSETS.WEEE_BONUS}
            alt="WEEE_BONUS"
            width={112}
            height={42}
            className={styles.bonusImage}
            style={{ bottom: '7px' }}
          />
        )}

        {disabled && isPhoneMode && (
          <Image
            src={ASSETS.BOOTY_CALL}
            alt="BOOTY_CALL"
            width={112}
            height={42}
            className={styles.bonusImage}
            style={{ bottom: '9px' }}
          />
        )}

        {disabled && isPlungerMode && (
          <Image
            src={ASSETS.PLUNGER_RUSH}
            alt="PLUNGER_RUSH"
            width={112}
            height={42}
            className={styles.bonusImage}
            style={{ bottom: '7px' }}
          />
        )}
      </div>

      {/* Plus Button Desktop */}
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
