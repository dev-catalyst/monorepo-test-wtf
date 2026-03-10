import { useCallback, useEffect, useMemo, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { PixiRendererProvider } from '@/context/PixiRendererContext';
import { useBonusMode } from '@/hooks/useBonusMode';
import { BONUS_MODE } from '@/lib/constants';
import { FlushBonusType, useFlushStore } from '@/store/useRoyalFlushStore';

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

  // Update ref when sounds change
  useEffect(() => {
    backgroundMusicRef.current = sounds.backgroundMusic;
  }, [sounds.backgroundMusic]);

  const handleBonusWin = useCallback((outcome: number, betAmount: number) => {
    // This will be called when bonus finishes and winner is shown
    console.log('Bonus win:', { outcome, betAmount });
  }, []);

  const bonusMode = useBonusMode(handleBonusWin);

  // Debug winner display states
  useEffect(() => {
    console.log('Winner display states:', {
      showPooWinner: bonusMode.showPooWinner,
      showPeeWinner: bonusMode.showPeeWinner,
      showPhoneWinner: bonusMode.showPhoneWinner,
      showPlungerWinner: bonusMode.showPlungerWinner,
    });
  }, [
    bonusMode.showPooWinner,
    bonusMode.showPeeWinner,
    bonusMode.showPhoneWinner,
    bonusMode.showPlungerWinner,
  ]);

  // All active rounds (not completed)
  const activeRounds = useMemo(
    () => Object.values(rounds).filter((r) => r.status !== 'pending'),
    [rounds],
  );

  /** Bonus overlay */
  const activeBonus = useMemo(
    () => activeRounds.find((r) => r.status === 'bonus'),
    [activeRounds],
  );

  const handleRoundComplete = useCallback(
    (roundId: string) => {
      const round = rounds[roundId];
      if (!round) return;

      // Calculate win amount
      const winAmount = round.multiplier * round.betAmount;

      console.log('Round complete:', {
        roundId,
        bonusType: round.bonusType,
        multiplier: round.multiplier,
        betAmount: round.betAmount,
        winAmount,
      });

      // If this is a bonus round, handle via bonus mode
      if (round.bonusType && round.bonusType !== 'none') {
        switch (round.bonusType) {
          case 'poo':
            bonusMode.handlePooFinished(round.multiplier, round.betAmount);
            break;
          case 'pee':
            bonusMode.handlePeeFinished(round.multiplier, round.betAmount);
            break;
          case 'phone':
            bonusMode.handlePhoneFinished(round.multiplier, round.betAmount);
            break;
          case 'plunger':
            bonusMode.handlePlungerFinished(round.multiplier, round.betAmount);
            break;
        }

        // Resume background music after winner screen disappears
        setTimeout(() => {
          if (backgroundMusicRef.current) {
            backgroundMusicRef.current.play().catch(() => {
              /* Ignore autoplay errors */
            });
          }
        }, BONUS_MODE.WINNER_DISPLAY_DURATION);
      } else {
        // Regular round - just complete and play hit sound
        sounds.hit.play();
      }

      completeRound(roundId);
    },
    [rounds, completeRound, bonusMode, sounds.hit],
  );

  const handleBonusStart = useCallback(
    (roundId: string, bonusType: FlushBonusType) => {
      // Pause background music when bonus starts
      if (backgroundMusicRef.current) {
        backgroundMusicRef.current.pause();
      }

      // Trigger bonus audio via bonus mode
      switch (bonusType) {
        case 'poo':
          bonusMode.triggerPooBonus();
          break;
        case 'pee':
          bonusMode.triggerPeeBonus();
          break;
        case 'phone':
          bonusMode.triggerPhoneBonus();
          break;
        case 'plunger':
          bonusMode.triggerPlungerBonus();
          break;
      }

      triggerBonus(roundId, bonusType);
      console.log({ roundId, bonusType });
    },
    [triggerBonus, bonusMode],
  );

  return (
    <PixiRendererProvider>
      <div className="relative w-full h-full">
        <NotificationArea />
        <SettingsSidebar />

        <FlushCanvas />

        <FallingObject
          activeRounds={activeRounds}
          activeBonus={activeBonus}
          onRoundFinish={handleRoundComplete}
          onBonusStart={handleBonusStart}
        />
        <MultiplierRenderer
          hideMultiplier={
            bonusMode.showPooWinner ||
            bonusMode.showPeeWinner ||
            bonusMode.showPhoneWinner ||
            bonusMode.showPlungerWinner
          }
        />

        <BonusOverlays activeBonus={activeBonus} />

        {/* Winner displays */}
        {bonusMode.showPooWinner && bonusMode.pooWinData && (
          <WinnerDisplay
            multiplier={bonusMode.pooWinData.multiplier}
            winAmount={bonusMode.pooWinData.winAmount}
            bonusType="poo"
          />
        )}
        {bonusMode.showPeeWinner && bonusMode.peeWinData && (
          <WinnerDisplay
            multiplier={bonusMode.peeWinData.multiplier}
            winAmount={bonusMode.peeWinData.winAmount}
            bonusType="pee"
          />
        )}
        {bonusMode.showPhoneWinner && bonusMode.phoneWinData && (
          <WinnerDisplay
            multiplier={bonusMode.phoneWinData.multiplier}
            winAmount={bonusMode.phoneWinData.winAmount}
            bonusType="phone"
          />
        )}
        {bonusMode.showPlungerWinner && bonusMode.plungerWinData && (
          <WinnerDisplay
            multiplier={bonusMode.plungerWinData.multiplier}
            winAmount={bonusMode.plungerWinData.winAmount}
            bonusType="plunger"
          />
        )}
      </div>
    </PixiRendererProvider>
  );
}
