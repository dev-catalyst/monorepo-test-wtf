import { useCallback, useEffect, useRef, useState } from 'react';

import Image from 'next/image';

import * as PIXI from 'pixi.js';
import { useAssets } from '@/context/AssetContext';
import { ASSETS, COLORS, RISK_LEVELS, RiskLevel } from '@/lib/constants';
import { selectCanPlaceBet, useFlushStore } from '@/store/useRoyalFlushStore';

import {
  GameStats,
  RiskSelector,
  useGameClient,
  useGameStore,
  useMobileDetect,
} from '@wtfstudios/game-ui';

import styles from './GameControls.module.css';
import AutoplaySettings from './autoplay-settings';
import BetControls from './bet-controls';

export const GameControls = () => {
  const client = useGameClient();
  const isAuto = useFlushStore((s) => s.isAuto);
  const { balance, setBalance } = useGameStore();
  const {
    betAmount,
    addRound,
    autoRemaining,
    startAutoplay,
    decrementAutoplay,
  } = useFlushStore();
  const stopAutoplay = useFlushStore((s) => s.stopAutoplay);
  const currentRisk = useFlushStore((s) => s.currentRisk);

  const { isMobile } = useMobileDetect();

  // Disable risk selector when any bonus is active
  const canBet = useFlushStore(selectCanPlaceBet);

  const [showAutoplaySettings, setShowAutoplaySettings] = useState(false);

  const { flushingItems } = useAssets();

  const lastRunRef = useRef(0);
  const THROTTLE_MS = 600;

  const startGame = useCallback(async () => {
    const now = Date.now();

    // 🚫 Throttle
    if (now - lastRunRef.current < THROTTLE_MS) return;
    lastRunRef.current = now;

    if (
      betAmount == null ||
      balance == null ||
      betAmount <= 0 ||
      betAmount > balance
    )
      return;

    try {
      const response = await client.placeBet({
        amount: betAmount,
      });
      setBalance(response.balance);

      const texture: PIXI.Texture =
        flushingItems.length > 0
          ? flushingItems[Math.floor(Math.random() * flushingItems.length)]
          : PIXI.Texture.EMPTY;

      const roundId = response.round_id;

      addRound(roundId, betAmount, texture);
      if (isAuto) decrementAutoplay();
    } catch {
      if (isAuto) stopAutoplay();
    }
  }, [isAuto, balance, betAmount, currentRisk]);

  const handleBetClick = async () => {
    if (isAuto) {
      stopAutoplay();
    } else {
      await startGame();
    }
  };

  const handleAutoplayClick = () => {
    if (isAuto) {
      stopAutoplay();
    } else {
      setShowAutoplaySettings(true);
    }
  };

  useEffect(() => {
    if (!isAuto) return;

    const interval = setInterval(() => {
      if (autoRemaining > 0) {
        startGame();
      }
    }, THROTTLE_MS * 1.5);

    return () => clearInterval(interval);
  }, [isAuto, autoRemaining, startGame]);

  return (
    <div className={styles.wrapper}>
      {isMobile && (
        <div className={styles.marblesBG}>
          <Image
            src={ASSETS.MARBLES}
            alt="Marbles Bg"
            width={320}
            height={400}
          />
        </div>
      )}
      <div className={styles.leftContainer}>
        {/* RISK LEVEL */}
        <RiskSelector
          currentRisk={currentRisk}
          onRiskChange={(r) => useFlushStore.getState().setRisk(r as RiskLevel)}
          riskLevels={[...RISK_LEVELS]}
          colors={COLORS}
          disabled={!canBet}
        />

        {/* GAME STATS */}
        {!isMobile && <GameStats betAmount={betAmount} />}
      </div>

      <div className={styles.rightContainer}>
        {/* BET CONTROLS */}
        <BetControls
          onAutoplayClick={handleAutoplayClick}
          onBetClick={handleBetClick}
        />

        {/* AUTOPLAY */}
        <AutoplaySettings
          onStart={(plays, bet, risk) => {
            startAutoplay(plays, bet, risk);
            setShowAutoplaySettings(false);
          }}
          isOpen={showAutoplaySettings}
          onClose={() => setShowAutoplaySettings(false)}
        />
      </div>
      {isMobile && (
        <div className={styles.bottomContainer}>
          <GameStats betAmount={betAmount} />
        </div>
      )}
    </div>
  );
};
