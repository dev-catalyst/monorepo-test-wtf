'use client';

import { useCallback, useMemo } from 'react';

import { PixiRendererProvider } from '@/context/PixiRendererContext';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import { FlushCanvas } from './FlushCanvas';
import styles from './FlushGame.module.css';
import {
  BootyCallOverlay,
  PlungerRushOverlay,
  TurdTimeOverlay,
  WeeBonusOverlay,
} from './bonus-overlays';
import { FallingObject } from './falling-object/FallingObject';
import { MultiplierRoulette } from './multiplier-roulette/MultiplierRoulette';

/**
 * Main Game Orchestrator
 *
 * Responsibilities:
 * - Reads round state from store
 * - Controls object lifecycle
 * - Controls multiplier resolution
 * - Controls bonus overlays
 * - Cleans up completed rounds
 */

export function FlushGame() {
  const { rounds, currentRisk, startRound, completeRound, removeRound } =
    useFlushStore();

  const roundList = useMemo(() => Object.values(rounds), [rounds]);

  /**
   * Object reached vortex center
   */
  const handleObjectArrive = useCallback(
    (roundId: string) => {
      startRound(roundId);
    },
    [startRound],
  );

  /**
   * Multiplier finished spinning
   */
  const handleMultiplierResolved = useCallback(
    (roundId: string, multiplier: number) => {
      const round = rounds[roundId];
      if (!round) return;

      completeRound(roundId, multiplier);

      // cleanup after animation delay
      setTimeout(() => {
        removeRound(roundId);
      }, 1200);
    },
    [rounds, completeRound, removeRound],
  );

  /**
   * Pending falling objects
   */
  const fallingRounds = useMemo(
    () => roundList.filter((r) => r.status === 'pending'),
    [roundList],
  );

  /**
   * Spinning multiplier rounds
   */
  const spinningRounds = useMemo(
    () => roundList.filter((r) => r.status === 'spinning'),
    [roundList],
  );

  /**
   * Active bonus (only one at a time)
   */
  const activeBonusRound = useMemo(
    () => roundList.find((r) => r.status === 'bonus'),
    [roundList],
  );

  const handleBonusComplete = useCallback(() => {
    if (!activeBonusRound) return;

    completeRound(activeBonusRound.roundId, activeBonusRound.multiplier ?? 1);

    setTimeout(() => {
      removeRound(activeBonusRound.roundId);
    }, 800);
  }, [activeBonusRound, completeRound, removeRound]);

  return (
    <PixiRendererProvider>
      <div className={styles.container}>
        {/* ---------------- Canvas Layer ---------------- */}
        <div className={styles.canvasLayer}>
          <FlushCanvas />
        </div>

        {/* ---------------- Falling Objects (renderless) ---------------- */}
        {fallingRounds.map((round) => (
          <FallingObject
            key={round.roundId}
            roundId={round.roundId}
            betAmount={round.betAmount}
            onArrive={() => handleObjectArrive(round.roundId)}
          />
        ))}

        {/* ---------------- Multiplier Roulette (DOM overlay) ---------------- */}
        {spinningRounds.map((round) => (
          <MultiplierRoulette
            key={`roulette-${round.roundId}`}
            risk={currentRisk}
            onComplete={(multiplier) =>
              handleMultiplierResolved(round.roundId, multiplier)
            }
          />
        ))}

        {activeBonusRound && (
          <div className={styles.overlayLayer}>
            {activeBonusRound.bonusType === 'poo' && (
              <TurdTimeOverlay onAnimationComplete={handleBonusComplete} />
            )}
            {activeBonusRound.bonusType === 'pee' && (
              <WeeBonusOverlay onAnimationComplete={handleBonusComplete} />
            )}
            {activeBonusRound.bonusType === 'phone' && (
              <BootyCallOverlay onAnimationComplete={handleBonusComplete} />
            )}
            {activeBonusRound.bonusType === 'plunger' && (
              <PlungerRushOverlay onAnimationComplete={handleBonusComplete} />
            )}
          </div>
        )}
      </div>
    </PixiRendererProvider>
  );
}
