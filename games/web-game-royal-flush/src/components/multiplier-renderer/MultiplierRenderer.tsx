'use client';

import { useEffect, useRef } from 'react';

import { usePixiRenderer } from '@/context/PixiRendererContext';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import { ANIMATION } from '@/lib/constants';
import { generateVisualOutcome } from '@/lib/gameLogic';
import { useFlushStore } from '@/store/useRoyalFlushStore';

interface MultiplierRendererProps {
  hideMultiplier?: boolean;
}

export default function MultiplierRenderer({
  hideMultiplier = false,
}: MultiplierRendererProps) {
  const renderer = usePixiRenderer();
  const app = renderer?.app;
  const { isMobile } = useMobileDetect();
  const rounds = useFlushStore((s) => s.rounds);
  const currentRisk = useFlushStore((s) => s.currentRisk);
  const hasPlacedFirstBet = useFlushStore((s) => s.hasPlacedFirstBet);

  // Active rounds
  const activeRounds = Object.values(rounds).filter(
    (r) => r.status !== 'pending',
  );
  const hasActiveRounds = activeRounds.length > 0;

  // Refs for animation and last win
  const displayMultiplierRef = useRef(1); // Current animated multiplier
  const lastMultiplierRef = useRef(1); // Store last win for reference
  const lastUpdateRef = useRef(Date.now()); // Ticker timing

  /** Update last win multiplier when a round completes */
  useEffect(() => {
    const completedRounds = Object.values(rounds).filter(
      (r) => r.status === 'completed',
    );
    if (!completedRounds.length) return;

    const lastRound = completedRounds[completedRounds.length - 1];
    lastMultiplierRef.current = lastRound.multiplier;
    displayMultiplierRef.current = lastRound.multiplier;
  }, [rounds]);

  /** Reset animation when new round starts */
  useEffect(() => {
    if (hasActiveRounds) {
      displayMultiplierRef.current = generateVisualOutcome(currentRisk);
      lastUpdateRef.current = Date.now();
    }
  }, [hasActiveRounds, currentRisk]);

  /** Pixi ticker for multiplier animation */
  useEffect(() => {
    if (!app || !renderer) return;

    console.log('MultiplierRenderer hideMultiplier:', hideMultiplier);

    const tick = () => {
      const now = Date.now();
      const centerX = app.screen.width / 2;
      const centerY = app.screen.height / 2;

      // Update multiplier at intervals using generateVisualOutcome (continuously after first bet)
      if (
        hasPlacedFirstBet &&
        now - lastUpdateRef.current > ANIMATION.MULTIPLIER_UPDATE_INTERVAL
      ) {
        displayMultiplierRef.current = generateVisualOutcome(currentRisk);
        lastUpdateRef.current = now;
      }

      // Show READY if never bet, otherwise show animated multiplier
      // Hide multiplier when winner display is showing
      if (!hideMultiplier) {
        renderer.drawMultiplier(
          centerX,
          centerY,
          displayMultiplierRef.current,
          activeRounds.length,
          lastMultiplierRef.current,
          hasPlacedFirstBet,
          isMobile,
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
    hasActiveRounds,
    rounds,
    currentRisk,
    hasPlacedFirstBet,
    hideMultiplier,
  ]);

  return null;
}
