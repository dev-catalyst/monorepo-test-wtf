import { useState } from 'react';

import Image from 'next/image';

import SVGIcon from '@/components/svg-icon';
import {
  ASSETS,
  COLORS,
  GAME_SETTINGS,
  RISK_LEVELS,
  RiskLevel,
} from '@/lib/constants';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import { useGameStore } from '@wtfstudios/game-ui';

import styles from './AutoplaySettings.module.css';

interface AutoplaySettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onStart: (numberOfPlays: number, betAmount: number, risk: RiskLevel) => void;
}

export default function AutoplaySettings({
  isOpen,
  onClose,
  onStart,
}: AutoplaySettingsProps) {
  const risk = useFlushStore((s) => s.currentRisk);
  const setRisk = useFlushStore((s) => s.setRisk);
  const betAmount = useFlushStore((s) => s.betAmount);
  const setBetAmount = useFlushStore((s) => s.setBetAmount);
  const startAutoplay = useFlushStore((s) => s.startAutoplay);
  const isAuto = useFlushStore((s) => s.isAuto);
  const stopAutoplay = useFlushStore((s) => s.stopAutoplay);
  const balance = useGameStore((s) => s.balance); // ! TO FIX - check balance logic

  const [numberOfPlays, setNumberOfPlays] = useState(100);

  if (!isOpen) return null;

  const handleStartAutoplay = () => {
    stopAutoplay();
    onStart(numberOfPlays, betAmount, risk);
    startAutoplay(numberOfPlays, betAmount, risk);
    onClose();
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
  };

  const decrementBet = () => {
    const newAmount = Math.max(
      betAmount - GAME_SETTINGS.BET_INCREMENT,
      GAME_SETTINGS.MIN_BET,
    );

    setBetAmount(newAmount);
  };

  const setMaxBet = () => {
    // Guard against null/undefined balance
    if (balance == null) return;

    const maxBet = Math.min(balance, GAME_SETTINGS.MAX_BET);
    // Ensure we don't go below minimum
    setBetAmount(Math.max(GAME_SETTINGS.MIN_BET, maxBet));
  };

  return (
    <div className={styles.overlay}>
      {/* Backdrop with blur */}
      <div className={styles.backdrop} onClick={onClose} />

      {/* Popup */}
      <div className={styles.popup}>
        <Image
          src={ASSETS.AUTOPLAY_MODAL_BG}
          alt={'Autoplay Modal Background'}
          width={400}
          height={400}
          className={styles.popupBg}
        />
        <div className={styles.popupContent}>
          {/* Close Button */}
          <button onClick={onClose} className={styles.closeButton}>
            <SVGIcon name="closeIcon" />
          </button>

          {/* Title */}
          <div className={styles.titleWrapper}>
            <h3 className={styles.title}>AUTOPLAY SETTINGS</h3>
          </div>

          {/* Risk Level */}
          <div className={styles.section}>
            <div className={styles.riskSelectorWrapper}>
              <button
                onClick={() => {
                  const currentIndex = RISK_LEVELS.indexOf(risk);
                  const nextIndex = (currentIndex + 1) % RISK_LEVELS.length;
                  setRisk(RISK_LEVELS[nextIndex]);
                }}
                className={styles.riskLevelButton}
                style={{
                  border: `2px solid ${COLORS[risk]}`,
                }}
              >
                <div className={styles.riskLevelButtonContainer}>
                  {/* Left Arrow */}
                  <SVGIcon
                    name="leftArrow"
                    style={{
                      color: COLORS[risk],
                      fill: COLORS[risk],
                    }}
                    customClass={styles.svgArrow}
                  />

                  <div className={styles.btnTextRow}>
                    <div className={styles.riskTopText}>Risk</div>
                    <div
                      className={styles.riskText}
                      style={{ color: COLORS[risk] }}
                    >
                      {risk === 'low'
                        ? 'LOW'
                        : risk === 'medium'
                          ? 'MED'
                          : 'HIGH'}
                    </div>
                  </div>

                  {/* Right Arrow */}
                  <SVGIcon
                    name="rightArrow"
                    style={{
                      color: COLORS[risk],
                      fill: COLORS[risk],
                    }}
                    customClass={styles.svgArrow}
                  />
                </div>
              </button>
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

          {/* Number of Plays */}
          <div className={styles.section}>
            <label className={styles.label}>Number of Plays</label>
            <div className={styles.rangeWrapper}>
              <input
                type="range"
                min="1"
                max="100"
                value={numberOfPlays}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setNumberOfPlays(val);
                }}
                className={styles.rangeSlider}
                style={{
                  background: `linear-gradient(to right, #0f0 0%, #0f0 ${(numberOfPlays / 100) * 100}%, #1c1c1c ${(numberOfPlays / 100) * 100}%, #1c1c1c 100%)`,
                }}
              />
              <div className={styles.rangeValueWrapper}>
                <span className={styles.rangeValue}>{numberOfPlays}</span>
                <button
                  className={styles.maxPlaysButton}
                  onClick={() => setNumberOfPlays(100)}
                  aria-label="Set number of plays to maximum"
                >
                  <SVGIcon name="infiniteIcon" />
                </button>
              </div>
            </div>
          </div>

          {/* Start Button */}
          <button
            disabled={isAuto}
            onClick={handleStartAutoplay}
            className={styles.startButton}
          >
            Start Autoplay
          </button>
        </div>
      </div>
    </div>
  );
}
