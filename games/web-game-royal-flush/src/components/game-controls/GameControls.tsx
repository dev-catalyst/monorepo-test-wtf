import { useCallback, useEffect, useState } from 'react';

import * as PIXI from 'pixi.js';
import { useAssets } from '@/context/AssetContext';
import { getBonusAnimationType } from '@/lib/gameLogic';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

import styles from './GameControls.module.css';
import AutoplaySettings from './autoplay-settings';
import BetControls from './bet-controls';
import GameStats from './game-stats/GameStats';
import RiskSelector from './risk-selector';

export const GameControls = () => {
  const client = useGameClient();
  const isAuto = useFlushStore((s) => s.isAuto);
  const { balance, setBalance } = useGameStore();
  const {
    betAmount,
    addRound,
    currentRisk,
    autoRemaining,
    startAutoplay,
    decrementAutoplay,
  } = useFlushStore();
  const stopAutoplay = useFlushStore((s) => s.stopAutoplay);

  const [showAutoplaySettings, setShowAutoplaySettings] = useState(false);

  const { flushingItems } = useAssets();

  useEffect(() => {
    if (!isAuto) return;

    if (autoRemaining > 0) {
      (async () => {
        await startGame();
      })();
    }
  }, [isAuto, autoRemaining]);

  const startGame = useCallback(async () => {
    if (
      betAmount == null ||
      balance == null ||
      betAmount <= 0 ||
      betAmount > balance
    )
      return;
    const response = await client.placeBet({
      amount: betAmount,
    });
    setBalance(response.balance);

    const trackResponse = await client.trackEvent({
      round_id: response.round_id,
      event_type: 'FLUSH_EVENT',
    });

    const multiplier = trackResponse.round_results?.multiplier || 0;
    const result = trackResponse.round_results?.result || 0;
    const bonusType = getBonusAnimationType(multiplier, currentRisk);

    const texture: PIXI.Texture =
      flushingItems.length > 0
        ? flushingItems[Math.floor(Math.random() * flushingItems.length)]
        : PIXI.Texture.EMPTY;

    const roundId = response.round_id;

    addRound(roundId, betAmount, texture, bonusType, multiplier, result);
    if (isAuto) decrementAutoplay();
  }, [isAuto, balance, betAmount]);

  const handleBetClick = async () => {
    if (isAuto) {
      stopAutoplay();
    } else {
      startGame();
    }
  };

  const handleAutoplayClick = () => {
    if (isAuto) {
      stopAutoplay();
    } else {
      setShowAutoplaySettings(true);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.leftContainer}>
        {/* RISK LEVEL */}
        <RiskSelector />

        {/* GAME STATS */}
        <GameStats />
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
    </div>
  );
};
