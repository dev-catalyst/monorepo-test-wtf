'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAssets } from '@/context/AssetContext';
import { PixiRendererProvider } from '@/context/PixiRendererContext';
import { useBonusAudio } from '@/hooks/useBonusAudio';
import { BONUS_MODE } from '@/lib/constants';
import { FlushRound, useFlushStore } from '@/store/useRoyalFlushStore';

import styles from './FlushGame.module.css';
import { BonusOverlays } from './bonus-overlays/BonusOverlay';
import FallingObject from './falling-object/FallingObject';
import { FlushCanvas } from './flush-canvas/FlushCanvas';
import MultiplierRenderer from './multiplier-renderer/MultiplierRenderer';
import { NotificationArea } from './notification-area';
import SettingsSidebar from './settings-sidebar/SettingsSidebar';
import WinnerDisplay from './winner-display/WinnerDisplay';

export function FlushGame() {
  const { rounds, completeRound } = useFlushStore();
  const { sounds } = useAssets();

  const backgroundMusicRef = useRef(sounds.backgroundMusic);
  const processedBonusesRef = useRef<Set<string>>(new Set());

  const { playBonusSound, stopBonusSound, playWinSound } = useBonusAudio();

  /** ACTIVE BONUS STATE */
  const [activeBonus, setActiveBonus] = useState<FlushRound | null>(null);
  const [overlayComplete, setOverlayComplete] = useState(false);

  useEffect(() => {
    backgroundMusicRef.current = sounds.backgroundMusic;
  }, [sounds.backgroundMusic]);

  /** All active rounds */
  const activeRounds = useMemo(
    () => Object.values(rounds).filter((r) => r.status !== 'pending'),
    [rounds],
  );

  /** queued bonuses */
  const bonusRounds = useMemo(
    () =>
      activeRounds.filter(
        (r) =>
          r.status === 'bonus' && !processedBonusesRef.current.has(r.roundId),
      ),
    [activeRounds],
  );

  /** Winner display */
  const completedBonus = useMemo(
    () =>
      activeRounds.find(
        (r) => r.status === 'completed' && r.bonusType !== 'none',
      ),
    [activeRounds],
  );

  /** Start next bonus */
  useEffect(() => {
    if (activeBonus) return;

    const next = bonusRounds[0];
    if (!next) return;

    processedBonusesRef.current.add(next.roundId);

    setActiveBonus(next);
    setOverlayComplete(false);

    playBonusSound(next.bonusType);
  }, [bonusRounds, activeBonus, playBonusSound]);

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

      setTimeout(() => {
        setActiveBonus(null);
        setOverlayComplete(false);

        backgroundMusicRef.current?.play();
      }, BONUS_MODE.WINNER_DISPLAY_DURATION);
    },
    [rounds, completeRound, sounds.hit, stopBonusSound, playWinSound],
  );

  /** Overlay finished */
  const handleOverlayComplete = useCallback(() => {
    setOverlayComplete(true);
    backgroundMusicRef.current?.pause();
  }, []);

  return (
    <PixiRendererProvider>
      <div className={styles.flushGameRow}>
        <NotificationArea />
        <SettingsSidebar />

        <FlushCanvas />

        <FallingObject
          activeRounds={activeRounds}
          activeBonus={overlayComplete ? (activeBonus ?? undefined) : undefined}
          onRoundFinish={handleRoundComplete}
        />

        <MultiplierRenderer hideMultiplier={!!completedBonus} />

        {!overlayComplete && activeBonus && (
          <BonusOverlays
            activeBonus={activeBonus}
            onAnimationComplete={handleOverlayComplete}
          />
        )}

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
