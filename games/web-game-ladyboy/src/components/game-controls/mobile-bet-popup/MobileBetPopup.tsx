import Image from 'next/image';

import {
  ASSETS,
  COLORS,
  GAME_SETTINGS,
  RISK_LEVELS,
  RiskLevel,
} from '@/lib/constants';
import { useLadyboyStore } from '@/store/useLadyboyStore';

import { RiskSelector, SVGIcon, useGameStore } from '@wtfstudios/game-ui';

import styles from './MobileBetPopup.module.css';

interface MobileBetPopupProps {
  onPlay: () => void;
  onAutoplayClick: () => void;
}

export default function MobileBetPopup({
  onPlay,
  onAutoplayClick,
}: MobileBetPopupProps) {
  const betAmount = useLadyboyStore((s) => s.betAmount);
  const setBetAmount = useLadyboyStore((s) => s.setBetAmount);
  const risk = useLadyboyStore((s) => s.currentRisk);
  const balance = useGameStore((s) => s.balance);

  const incrementBet = () => {
    if (balance == null) return;
    const newAmount = Math.min(
      balance,
      GAME_SETTINGS.MAX_BET,
      betAmount + GAME_SETTINGS.BET_INCREMENT,
    );
    setBetAmount(Math.max(GAME_SETTINGS.MIN_BET, newAmount));
  };

  const decrementBet = () => {
    const newAmount = Math.max(
      betAmount - GAME_SETTINGS.BET_INCREMENT,
      GAME_SETTINGS.MIN_BET,
    );
    setBetAmount(newAmount);
  };

  const setMaxBet = () => {
    if (balance == null) return;
    const maxBet = Math.min(balance, GAME_SETTINGS.MAX_BET);
    setBetAmount(Math.max(GAME_SETTINGS.MIN_BET, maxBet));
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.backdrop} />

      <div className={styles.popup}>
        <Image
          src={ASSETS.AUTOPLAY_MODAL_BG}
          alt="Modal Background"
          width={400}
          height={400}
          className={styles.popupBg}
        />
        <div className={styles.popupContent}>
          {/* Logo */}
          <Image
            src={ASSETS.LOGO}
            alt="Ladyboy Logo"
            width={160}
            height={80}
            className={styles.logo}
          />

          {/* Risk Selector */}
          <div className={styles.section}>
            <div className={styles.riskSelectorWrapper}>
              <RiskSelector
                currentRisk={risk}
                onRiskChange={(r) =>
                  useLadyboyStore.getState().setRisk(r as RiskLevel)
                }
                riskLevels={[...RISK_LEVELS]}
                colors={COLORS}
                label="DIFFICULTY"
                fullWidth
              />
            </div>
          </div>

          {/* Bet Amount */}
          <div className={styles.section}>
            <div className={styles.betAmountContainer}>
              <div className={styles.betAmountControls}>
                <button onClick={decrementBet} className={styles.adjustButton}>
                  <SVGIcon name="minsIcon" />
                </button>
                <div className={styles.betAmountDisplay}>
                  <label className={styles.label}>Bet Amount</label>
                  <span className={styles.betAmountText}>
                    ${betAmount.toFixed(2)}
                  </span>
                  <button onClick={setMaxBet} className={styles.maxButton}>
                    MAX
                  </button>
                </div>
                <button onClick={incrementBet} className={styles.adjustButton}>
                  <SVGIcon name="plusIcon" />
                </button>
              </div>
            </div>
          </div>

          {/* Play Button */}
          <div className={styles.section}>
            <button onClick={onPlay} className={styles.playButton}>
              PLAY
            </button>
          </div>

          {/* Autoplay Button */}
          <button onClick={onAutoplayClick} className={styles.autoplayButton}>
            <div className={styles.autoplayInner}>
              <SVGIcon name="playIcon" customClass={styles.playIcon} />
              <span className={styles.autoplayText}>Autoplay</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
