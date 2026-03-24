'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useAssets } from '@/context/AssetContext';
import { PixiRendererProvider } from '@/context/PixiRendererContext';
import { useBonusAudio } from '@/hooks/useBonusAudio';
import { usePageVisibility } from '@/hooks/usePageVisibility';
import {
  selectActiveBonusRound,
  selectActiveFlushRounds,
  selectCanPlaceBet,
  selectCompletedBonusRound,
  useFlushStore,
} from '@/store/useRoyalFlushStore';

import styles from './FlushGame.module.css';
import { BonusOverlays } from './bonus-overlays/BonusOverlay';
import FallingObject from './falling-object/FallingObject';
import { FlushCanvas } from './flush-canvas/FlushCanvas';
import MultiplierRenderer from './multiplier-renderer/MultiplierRenderer';
import { NotificationArea } from './notification-area';
import SettingsSidebar from './settings-sidebar/SettingsSidebar';
import WinnerDisplay from './winner-display/WinnerDisplay';

export function FlushGame() {
  const { rounds, completeRound, triggerBonus } = useFlushStore();
  const { sounds } = useAssets();

  const backgroundMusicRef = useRef(sounds.backgroundMusic);

  const {
    playBonusSound,
    stopBonusSound,
    playWinSound,
    pauseAllBonusSounds,
    resumeBonusSounds,
  } = useBonusAudio();

  const bgMusicWasPlayingRef = useRef(false);

  useEffect(() => {
    backgroundMusicRef.current = sounds.backgroundMusic;
  }, [sounds.backgroundMusic]);

  usePageVisibility({
    onHidden: useCallback(() => {
      const bgMusic = backgroundMusicRef.current;
      bgMusicWasPlayingRef.current = !!bgMusic && !bgMusic.paused;
      bgMusic?.pause();
      pauseAllBonusSounds();
    }, [pauseAllBonusSounds]),
    onVisible: useCallback(() => {
      if (bgMusicWasPlayingRef.current) {
        backgroundMusicRef.current?.play();
      }
      resumeBonusSounds();
    }, [resumeBonusSounds]),
  });

  /** All active rounds */
  const canBet = useFlushStore(selectCanPlaceBet);
  const activeRounds = useFlushStore(selectActiveFlushRounds);

  // Bonus Rounds
  const [overlayShown, setOverlayShown] = useState(false);

  const activeBonusRound = useFlushStore(selectActiveBonusRound);
  const completedBonusRound = useFlushStore(selectCompletedBonusRound);

  const handleBonusStart = useCallback(
    (roundId: string) => {
      if (!canBet) return;
      const round = rounds[roundId];
      backgroundMusicRef.current?.pause();
      playBonusSound(round.bonusType);
      triggerBonus(roundId, round.bonusType);
      setOverlayShown(false);
    },
    [canBet, rounds, playBonusSound, triggerBonus],
  );

  /** Overlay finished */
  const handleOverlayComplete = useCallback(() => {
    setOverlayShown(true);
  }, []);

  /** Round completion */
  const handleRoundComplete = useCallback(
    (roundId: string) => {
      const round = rounds[roundId];
      if (!round) return;

      completeRound(roundId);

      if (round.bonusType === 'none') {
        sounds.hit.play();
        return;
      }

      stopBonusSound(round.bonusType);
      playWinSound();
    },
    [rounds, completeRound, sounds.hit, stopBonusSound, playWinSound],
  );

  useEffect(() => {
    if (!completedBonusRound) {
      backgroundMusicRef.current?.play();
      setOverlayShown(false);
    }
  }, [completedBonusRound]);

  return (
    <PixiRendererProvider>
      <div className={styles.flushGameRow}>
        <NotificationArea />
        <SettingsSidebar />

        <FlushCanvas />

        <FallingObject
          activeRounds={activeRounds}
          activeBonus={overlayShown ? activeBonusRound : undefined}
          onBonusStart={handleBonusStart}
          onRoundFinish={handleRoundComplete}
        />

        <MultiplierRenderer hideMultiplier={!!completedBonusRound} />

        {!overlayShown && activeBonusRound && (
          <BonusOverlays
            activeBonus={activeBonusRound}
            onAnimationComplete={handleOverlayComplete}
          />
        )}

        {!!completedBonusRound && (
          <WinnerDisplay
            multiplier={completedBonusRound.multiplier}
            winAmount={completedBonusRound.winAmount}
          />
        )}
      </div>
    </PixiRendererProvider>
  );
}
