import { useEffect, useMemo, useState } from 'react';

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

import styles from './AutoplaySettings.module.css';

interface AutoplaySettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onStart: (
    numberOfPlays: number,
    betAmount: number,
    risk: RiskLevel,
    cashOutDoor: number,
  ) => void;
}

export default function AutoplaySettings({
  isOpen,
  onClose,
  onStart,
}: AutoplaySettingsProps) {
  const risk = useLadyboyStore((s) => s.currentRisk);
  const betAmount = useLadyboyStore((s) => s.betAmount);
  const setBetAmount = useLadyboyStore((s) => s.setBetAmount);
  const isAuto = useLadyboyStore((s) => s.isAuto);
  const stopAutoplay = useLadyboyStore((s) => s.stopAutoplay);
  const balance = useGameStore((s) => s.balance); // ! TO FIX - check balance logic

  const [numberOfPlays, setNumberOfPlays] = useState(100);
  // Subscribe directly so the popup recovers if the multiplier table
  // arrives after this component mounts (e.g. during slow auth).
  const multipliers = useLadyboyStore((s) => s.multiplierTables[risk] ?? []);
  const totalDoors = multipliers.length;

  const [cashOutDoor, setCashOutDoor] = useState(totalDoors);

  // Reset cashOutDoor when risk changes (door count may differ)
  useEffect(() => {
    setCashOutDoor(multipliers.length);
  }, [multipliers]);

  // Multiplier at the chosen cashout door (flat, not compounded)
  const cashOutMultiplier = useMemo(
    () => multipliers[cashOutDoor - 1] ?? 1,
    [cashOutDoor, multipliers],
  );

  const cashOutWinAmount = betAmount * cashOutMultiplier;

  const formatCompact = (value: number): string => {
    if (value >= 1_000_000)
      return value.toLocaleString('en-US', {
        notation: 'compact',
        maximumFractionDigits: 2,
      });
    if (value >= 10_000)
      return value.toLocaleString('en-US', { maximumFractionDigits: 0 });
    return value.toFixed(2);
  };

  if (!isOpen) return null;

  const handleStartAutoplay = () => {
    stopAutoplay();
    onStart(numberOfPlays, betAmount, risk, cashOutDoor);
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

          {/* Cash Out */}
          <div className={styles.section}>
            <div className={styles.betAmountContainer}>
              <div className={styles.betAmountControls}>
                <button
                  onClick={() =>
                    setCashOutDoor((prev) => Math.max(1, prev - 1))
                  }
                  className={styles.adjustButton}
                >
                  <SVGIcon name="minsIcon" />
                </button>
                <div className={styles.cashOutDisplay}>
                  <label className={styles.label}>Cash Out</label>
                  <span className={styles.betAmountText}>
                    {cashOutDoor}
                    {cashOutDoor === 1
                      ? 'ST'
                      : cashOutDoor === 2
                        ? 'ND'
                        : cashOutDoor === 3
                          ? 'RD'
                          : 'TH'}{' '}
                    DOOR
                  </span>
                  <div className={styles.cashOutInfo}>
                    <span className={styles.multiplierBadge}>
                      {formatCompact(cashOutMultiplier)}x
                    </span>
                    <span className={styles.winAmount}>
                      ${formatCompact(cashOutWinAmount)} WIN
                    </span>
                  </div>
                </div>
                <button
                  onClick={() =>
                    setCashOutDoor((prev) => Math.min(totalDoors, prev + 1))
                  }
                  className={styles.adjustButton}
                >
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
