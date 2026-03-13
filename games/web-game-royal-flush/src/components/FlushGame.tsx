import { useCallback, useEffect, useMemo, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { PixiRendererProvider } from '@/context/PixiRendererContext';
import { useBonusAudio } from '@/hooks/useBonusAudio';
import { BONUS_MODE } from '@/lib/constants';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import styles from './FlushGame.module.css';
import { BonusOverlays } from './bonus-overlays/BonusOverlay';
import FallingObject from './falling-object/FallingObject';
import { FlushCanvas } from './flush-canvas/FlushCanvas';
import MultiplierRenderer from './multiplier-renderer/MultiplierRenderer';
import { NotificationArea } from './notification-area';
import SettingsSidebar from './settings-sidebar/SettingsSidebar';
import WinnerDisplay from './winner-display/WinnerDisplay';

export function FlushGame() {
  const { rounds, triggerBonus, completeRound } = useFlushStore();
  const { sounds } = useAssets();

  const backgroundMusicRef = useRef(sounds.backgroundMusic);

  const { playBonusSound, stopBonusSound, playWinSound } = useBonusAudio();

  // Update ref when sounds change
  useEffect(() => {
    backgroundMusicRef.current = sounds.backgroundMusic;
  }, [sounds.backgroundMusic]);

  // All active rounds (not completed)
  const activeRounds = useMemo(
    () => Object.values(rounds).filter((r) => r.status !== 'pending'),
    [rounds],
  );

  /** Bonus overlay */
  const inActiveBonus = useMemo(
    () =>
      activeRounds.find(
        (r) => r.status === 'spinning' && r.bonusType !== 'none',
      ),
    [activeRounds],
  );

  /** Active Bonus - after overlay */
  const activeBonus = useMemo(
    () => activeRounds.find((r) => r.status === 'bonus'),
    [activeRounds],
  );

  const completedBonus = useMemo(
    () =>
      activeRounds.find(
        (r) => r.status === 'completed' && r.bonusType !== 'none',
      ),
    [activeRounds],
  );

  const handleRoundComplete = useCallback(
    (roundId: string) => {
      const round = rounds[roundId];
      if (!round) return;

      completeRound(roundId);

      if (round.bonusType === 'none') {
        sounds.hit.play();
      } else {
        stopBonusSound(round.bonusType);
        playWinSound();

        setTimeout(() => {
          if (backgroundMusicRef.current) {
            backgroundMusicRef.current.play();
          }
        }, BONUS_MODE.WINNER_DISPLAY_DURATION);
      }
    },
    [rounds, completeRound, sounds.hit],
  );

  const handleOverlayComplete = useCallback(() => {
    if (!inActiveBonus) return;

    if (backgroundMusicRef.current) {
      backgroundMusicRef.current.pause();
    }

    // Trigger Bonus Sound
    playBonusSound(inActiveBonus.bonusType);

    // Trigger Bonus Round

    triggerBonus(inActiveBonus.roundId, inActiveBonus.bonusType);
  }, [inActiveBonus, triggerBonus, playBonusSound]);

  console.log({ rounds, inActiveBonus, activeBonus });
  return (
    <PixiRendererProvider>
      <div className={styles.flushGameRow}>
        <NotificationArea />
        <SettingsSidebar />

        <FlushCanvas />

        <FallingObject
          activeRounds={activeRounds}
          activeBonus={activeBonus}
          onRoundFinish={handleRoundComplete}
        />

        <MultiplierRenderer hideMultiplier={!!completedBonus} />

        {/* InActiveBonus */}
        <BonusOverlays
          activeBonus={inActiveBonus}
          onAnimationComplete={handleOverlayComplete}
        />

        {/* Winner displays */}
        {!!completedBonus && (
          <WinnerDisplay
            multiplier={completedBonus.multiplier}
            winAmount={completedBonus.winAmount}
          />
        )}
      </div>
    </PixiRendererProvider>
  );
}
