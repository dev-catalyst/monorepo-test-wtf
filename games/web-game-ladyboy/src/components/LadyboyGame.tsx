'use client';

import { useCallback, useEffect } from 'react';

import { useAssets } from '@/context/AssetContext';
import {
  PixiRendererProvider,
  usePixiRenderer,
} from '@/context/PixiRendererContext';
import { useLadyboyStore } from '@/store/useLadyboyStore';

import {
  GameFooter,
  SettingsSidebar,
  howToPlayStyles,
} from '@wtfstudios/game-ui';

import styles from './LadyboyGame.module.css';
import { GameControls } from './game-controls';
import { LadyboyCanvas } from './ladyboy-canvas';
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
  const { sounds } = useAssets();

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
        <SettingsSidebar
          backgroundMusic={sounds.backgroundMusic}
          howToPlayTitle="Ladyboy Game"
          howToPlayChildren={
            <div style={howToPlayStyles.container}>
              <div style={howToPlayStyles.section}>
                <h3 style={howToPlayStyles.subtitle}>How to play</h3>
                <p style={howToPlayStyles.text}>
                  Pick a door to reveal what&apos;s behind it. Find a hooker and
                  you win! But watch out — find the ladyboy and you lose your
                  bet.
                </p>
              </div>
              <div style={howToPlayStyles.section}>
                <h3 style={howToPlayStyles.subtitle}>Payouts</h3>
                <p style={howToPlayStyles.text}>
                  Increase the difficulty level for bigger potential wins. More
                  doors mean higher risk but much larger multipliers on
                  successful picks.
                </p>
              </div>
            </div>
          }
        />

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
