import { useCallback, useEffect, useState } from 'react';

import Image from 'next/image';

import * as PIXI from 'pixi.js';
import { useAssets } from '@/context/AssetContext';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { ASSETS } from '@/lib/constants';
import type { RiskLevel } from '@/lib/constants';
import { selectCanPlaceBet, useFlushStore } from '@/store/useRoyalFlushStore';

import type { PlaceBetRequest } from '@wtfstudios/game-client';
import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

import styles from './GameControls.module.css';
import AutoplaySettings from './autoplay-settings';
import BetControls from './bet-controls';
import GameStats from './game-stats/GameStats';
import RiskSelector from './risk-selector';

type ServerRiskLevel = NonNullable<PlaceBetRequest['risk_level']>;

const RISK_LEVEL_MAP: Record<RiskLevel, ServerRiskLevel> = {
  low: 'LOW' as ServerRiskLevel,
  medium: 'MEDIUM' as ServerRiskLevel,
  high: 'HIGH' as ServerRiskLevel,
};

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

  const startGame = useCallback(async () => {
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
        risk_level: RISK_LEVEL_MAP[currentRisk],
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

  useEffect(() => {
    if (!isAuto) return;

    if (autoRemaining > 0) {
      (async () => {
        await startGame();
      })();
    }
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
        <RiskSelector disabled={!canBet} />

        {/* GAME STATS */}
        {!isMobile && <GameStats />}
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
          <GameStats />
        </div>
      )}
    </div>
  );
};
