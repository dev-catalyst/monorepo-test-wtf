// MultiplierRoulette.tsx
import { useEffect, useRef, useState } from 'react';

import { RiskLevel } from '@/lib/constants';
import { ANIMATION } from '@/lib/constants';
import { generateVisualOutcome } from '@/lib/gameLogic';

const SPIN_DURATION = 3000; // ms of spinning before resolving

interface MultiplierRouletteProps {
  risk: RiskLevel;
  onComplete: (multiplier: number) => void;
}

export function MultiplierRoulette({
  risk,
  onComplete,
}: MultiplierRouletteProps) {
  const [display, setDisplay] = useState<number>(1.0);
  const resolvedRef = useRef(false);

  useEffect(() => {
    resolvedRef.current = false;

    // ── from GameCanvasPixi.tsx lines 882–903 ──
    // Rapidly spin a random visual multiplier at MULTIPLIER_UPDATE_INTERVAL cadence
    const spinInterval = setInterval(() => {
      setDisplay(generateVisualOutcome(risk));
    }, ANIMATION.MULTIPLIER_UPDATE_INTERVAL);

    // ── from GameCanvasPixi.tsx lines 911–943 ──
    // After SPIN_DURATION, resolve to final multiplier and notify parent
    const resolveTimeout = setTimeout(() => {
      clearInterval(spinInterval);
      if (resolvedRef.current) return;
      resolvedRef.current = true;

      const finalMultiplier = generateVisualOutcome(risk);
      setDisplay(finalMultiplier);
      onComplete(finalMultiplier);
    }, SPIN_DURATION);

    return () => {
      clearInterval(spinInterval);
      clearTimeout(resolveTimeout);
    };
  }, [risk, onComplete]);

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <span className="text-white text-5xl font-bold tabular-nums">
        {display.toFixed(2)}x
      </span>
    </div>
  );
}
