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

  const [inputValue, setInputValue] = useState(betAmount.toString());

  const [numberOfPlays, setNumberOfPlays] = useState(100);

  if (!isOpen) return null;

  const handleStartAutoplay = () => {
    stopAutoplay();
    onStart(numberOfPlays, betAmount, risk);
    startAutoplay(numberOfPlays, betAmount, risk);
    onClose();
  };

  const incrementBet = () => {
    const newAmount = Math.min(
      betAmount + GAME_SETTINGS.BET_INCREMENT,
      Math.min(balance ?? 0, GAME_SETTINGS.MAX_BET),
    );

    setInputValue(newAmount.toString());
    setBetAmount(newAmount);
  };

  const decrementBet = () => {
    const newAmount = Math.max(
      betAmount - GAME_SETTINGS.BET_INCREMENT,
      GAME_SETTINGS.MIN_BET,
    );

    setInputValue(newAmount.toString());
    setBetAmount(newAmount);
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
            <label className={styles.label}>Risk Level</label>
            <div className={styles.buttonGroup}>
              {RISK_LEVELS.map((level) => (
                <button
                  key={level}
                  onClick={() => setRisk(level)}
                  className={`${styles.riskButton} ${
                    risk === level ? styles.riskButtonActive : ''
                  }`}
                  style={{
                    ...(risk === level && {
                      color: COLORS[level],
                      borderColor: COLORS[level],
                      boxShadow: `0 0 20px ${COLORS[level]}80`,
                    }),
                  }}
                >
                  {level === 'medium'
                    ? 'Med'
                    : level.charAt(0).toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Bet Amount */}
          <div className={styles.section}>
            <label className={styles.label}>Bet Amount</label>
            <div className={styles.betAmountGroup}>
              <button onClick={decrementBet} className={styles.adjustButton}>
                <SVGIcon name="minsIcon" />
              </button>
              <div className={styles.betInputWrapper}>
                <span className={styles.dollarSign}>$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={inputValue}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Allow empty, numbers, and decimal point
                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                      setInputValue(value);
                      const numValue = parseFloat(value);
                      if (!isNaN(numValue) && numValue > 0) {
                        setBetAmount(
                          Math.min(
                            numValue,
                            Math.min(balance ?? 0, GAME_SETTINGS.MAX_BET),
                          ),
                        );
                      }
                    }
                  }}
                  onBlur={() => {
                    const numValue = parseFloat(inputValue);
                    if (isNaN(numValue) || numValue < GAME_SETTINGS.MIN_BET) {
                      setBetAmount(GAME_SETTINGS.MIN_BET);
                      setInputValue(GAME_SETTINGS.MIN_BET.toString());
                    } else {
                      const finalAmount = Math.min(
                        numValue,
                        Math.min(balance ?? 0, GAME_SETTINGS.MAX_BET),
                      );
                      setBetAmount(finalAmount);
                      setInputValue(finalAmount.toString());
                    }
                  }}
                  onFocus={(e) => e.target.select()}
                  className={styles.betInput}
                />
              </div>
              <button onClick={incrementBet} className={styles.adjustButton}>
                <SVGIcon name="plusIcon" />
              </button>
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
