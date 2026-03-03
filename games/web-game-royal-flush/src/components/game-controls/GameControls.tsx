import { useState } from 'react';

import { useFlushStore } from '@/store/useRoyalFlushStore';

import { useGameClient } from '@wtfstudios/game-ui';

import styles from './GameControls.module.css';
import AutoplaySettings from './autoplay-settings';
import BetControls from './bet-controls';
import GameStats from './game-stats/GameStats';
import RiskSelector from './risk-selector';

export const GameControls = () => {
  const client = useGameClient();
  const isAuto = useFlushStore((s) => s.isAuto);
  const { betAmount, addRound } = useFlushStore();
  const stopAutoplay = useFlushStore((s) => s.stopAutoplay);

  const [showAutoplaySettings, setShowAutoplaySettings] = useState(false);

  const handleBetClick = async () => {
    if (isAuto) {
      stopAutoplay();
    } else {
      const response = await client.placeBet({
        amount: betAmount,
      });
      addRound(response.round_id, betAmount);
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
          isOpen={showAutoplaySettings}
          onClose={() => setShowAutoplaySettings(false)}
        />
      </div>
    </div>
  );
};
