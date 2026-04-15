'use client';

import { useEffect, useRef } from 'react';

import { usePixiRenderer } from '@/context/PixiRendererContext';
import { ANIMATION } from '@/lib/constants';
import { generateVisualOutcome } from '@/lib/gameLogic';
import {
  selectActiveFlushRounds,
  selectCompletedFlushRounds,
  useFlushStore,
} from '@/store/useRoyalFlushStore';

import { useMobileDetect } from '@wtfstudios/game-ui';

interface MultiplierRendererProps {
  hideMultiplier?: boolean;
}

export default function MultiplierRenderer({
  hideMultiplier = false,
}: MultiplierRendererProps) {
  const renderer = usePixiRenderer();
  const app = renderer?.app;
  const { isMobile, isTablet } = useMobileDetect();
  const currentRisk = useFlushStore((s) => s.currentRisk);
  const hasPlacedFirstBet = useFlushStore((s) => s.hasPlacedFirstBet);
  const multiplierTables = useFlushStore((s) => s.multiplierTables);
  const multiplierTablesRef = useRef(multiplierTables);
  multiplierTablesRef.current = multiplierTables;

  // Active rounds
  const activeRounds = useFlushStore(selectActiveFlushRounds);
  const completedRounds = useFlushStore(selectCompletedFlushRounds);
  const hasActiveRounds = activeRounds.length > 0;
  const activeRoundsLengthRef = useRef(activeRounds.length);
  activeRoundsLengthRef.current = activeRounds.length;

  // Refs for animation and last win
  const displayMultiplierRef = useRef(1); // Current animated multiplier
  const lastMultiplierRef = useRef(1); // Store last win for reference
  const lastUpdateRef = useRef(Date.now()); // Ticker timing
  const freezeUntilRef = useRef(0); // Freeze display to show actual outcome after round is completed and item hits centre
  const lastProcessedRoundIdRef = useRef<string | null>(null); // Prevent re-freeze on stale completedRounds changes

  /** Update last win multiplier when a round completes */
  useEffect(() => {
    if (!completedRounds.length) return;

    const lastRound = completedRounds[completedRounds.length - 1];

    // Only freeze for genuinely new completions — the memoized selector
    // returns a new array reference on every rounds change, so without
    // this guard we'd re-freeze whenever a new bet is placed.
    if (lastRound.roundId === lastProcessedRoundIdRef.current) return;
    lastProcessedRoundIdRef.current = lastRound.roundId;

    lastMultiplierRef.current = lastRound.multiplier;
    displayMultiplierRef.current = lastRound.multiplier;
    freezeUntilRef.current =
      Date.now() + ANIMATION.OUTCOME_ANIMATION_FREEZE_DURATION;
  }, [completedRounds]);

  /** Reset animation when new round starts */
  useEffect(() => {
    if (hasActiveRounds) {
      displayMultiplierRef.current = generateVisualOutcome(
        currentRisk,
        multiplierTables?.[currentRisk] ?? [],
      );
      lastUpdateRef.current = Date.now();
    }
  }, [hasActiveRounds, currentRisk, multiplierTables]);

  /** Pixi ticker for multiplier animation */
  useEffect(() => {
    if (!app || !renderer) return;

    const tick = () => {
      const now = Date.now();
      const centerX = app.screen.width / 2;
      const centerY = app.screen.height / 2;

      // Decay impact flash/scale each frame
      renderer.updateImpactDecay();

      // Update multiplier at intervals using generateVisualOutcome (continuously after first bet)
      if (
        hasPlacedFirstBet &&
        now > freezeUntilRef.current &&
        now - lastUpdateRef.current > ANIMATION.MULTIPLIER_UPDATE_INTERVAL
      ) {
        displayMultiplierRef.current = generateVisualOutcome(
          currentRisk,
          multiplierTablesRef.current?.[currentRisk] ?? [],
        );
        lastUpdateRef.current = now;
      }

      // Show READY if never bet, otherwise show animated multiplier
      // Hide multiplier when winner display is showing
      if (!hideMultiplier) {
        renderer.drawMultiplier(
          centerX,
          centerY,
          displayMultiplierRef.current,
          activeRoundsLengthRef.current,
          lastMultiplierRef.current,
          hasPlacedFirstBet,
          isMobile,
          isTablet,
          false,
          null,
        );
      } else {
        // Clear the multiplier graphics and hide all text elements
        renderer.hideMultiplier();
      }
    };

    app.ticker.add(tick);

    return () => {
      app.ticker.remove(tick);
    };
  }, [
    app,
    renderer,
    isMobile,
    isTablet,
    hasActiveRounds,
    currentRisk,
    hasPlacedFirstBet,
    hideMultiplier,
  ]);

  return null;
}
