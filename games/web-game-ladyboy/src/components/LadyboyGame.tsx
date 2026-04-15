'use client';

import { useCallback, useEffect } from 'react';

import {
  PixiRendererProvider,
  usePixiRenderer,
} from '@/context/PixiRendererContext';
import { useLadyboyStore } from '@/store/useLadyboyStore';

import { GameFooter } from '@wtfstudios/game-ui';

import styles from './LadyboyGame.module.css';
import { GameControls } from './game-controls';
import { LadyboyCanvas } from './ladyboy-canvas';
import { NotificationArea } from './notification-area';
import SettingsSidebar from './settings-sidebar/SettingsSidebar';
import { WinnerPopup } from './winner-popup';

interface LadyboyGameProps {
  showFooter?: boolean;
}

/**
 * Ladyboy Game Component
 *
 * Main game orchestrator that:
 * - Manages game canvas
 * - Manages game audio
 *
 * Note: This game does not have bonus animations or overlays
 */
export function LadyboyGame({ showFooter = false }: LadyboyGameProps) {
  return (
    <PixiRendererProvider>
      <LadyboyGameInner showFooter={showFooter} />
    </PixiRendererProvider>
  );
}

function LadyboyGameInner({ showFooter }: { showFooter: boolean }) {
  const showWinnerPopup = useLadyboyStore((s) => s.showWinnerPopup);
  const winnerAmount = useLadyboyStore((s) => s.winnerAmount);
  const hideWinner = useLadyboyStore((s) => s.hideWinner);
  const resetGame = useLadyboyStore((s) => s.resetGame);
  const isAuto = useLadyboyStore((s) => s.isAuto);
  const renderer = usePixiRenderer();

  const handleCloseWinner = useCallback(() => {
    hideWinner();
    resetGame();
    // Reset the PixiJS renderer to initial visual state
    renderer?.resetAllDoors();
  }, [hideWinner, resetGame, renderer]);

  // Auto-close winner popup during autoplay so the next round can start
  useEffect(() => {
    if (showWinnerPopup && isAuto) {
      const timer = setTimeout(() => {
        handleCloseWinner();
      }, 1000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [showWinnerPopup, isAuto, handleCloseWinner]);

  return (
    <>
      <div className={styles.ladyboyGameRow}>
        <NotificationArea />
        <SettingsSidebar />

        <LadyboyCanvas />

        {/* TODO: Add game-specific components for animations */}
      </div>
      {showFooter && (
        <GameFooter>
          <GameControls />
        </GameFooter>
      )}

      {showWinnerPopup && (
        <WinnerPopup
          winAmount={winnerAmount}
          multiplier={
            winnerAmount > 0
              ? Math.round(winnerAmount / useLadyboyStore.getState().betAmount)
              : 0
          }
          onClose={handleCloseWinner}
        />
      )}
    </>
  );
}
