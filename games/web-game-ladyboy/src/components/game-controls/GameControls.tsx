import { useCallback, useEffect, useRef, useState } from 'react';

import SVGIcon from '@/components/svg-icon';
import { usePixiRenderer } from '@/context/PixiRendererContext';
import { DUMMY_GAME_RESULTS, GAME_SETTINGS } from '@/lib/constants';
import { selectCanPlaceBet, useLadyboyStore } from '@/store/useLadyboyStore';

import {
  useGameClient,
  useGameStore,
  useMobileDetect,
} from '@wtfstudios/game-ui';

import styles from './GameControls.module.css';
import AutoplaySettings from './autoplay-settings';
import BetControls from './bet-controls';
import GameStats from './game-stats/GameStats';
import RiskSelector from './risk-selector';

export const GameControls = () => {
  const client = useGameClient();
  const renderer = usePixiRenderer();

  useEffect(() => {
    console.log('[GameControls] Renderer changed:', !!renderer);
  }, [renderer]);

  const isAuto = useLadyboyStore((s) => s.isAuto);
  const { balance, setBalance } = useGameStore();
  const {
    betAmount,
    autoRemaining,
    startAutoplay,
    decrementAutoplay,
    setBetAmount,
  } = useLadyboyStore();
  const stopAutoplay = useLadyboyStore((s) => s.stopAutoplay);
  const currentRisk = useLadyboyStore((s) => s.currentRisk);
  const currentDoorIndex = useLadyboyStore((s) => s.currentDoorIndex);
  const openNextDoor = useLadyboyStore((s) => s.openNextDoor);
  const isGameInProgress = useLadyboyStore((s) => s.isGameInProgress);
  const startGameRound = useLadyboyStore((s) => s.startGameRound);
  const resetGame = useLadyboyStore((s) => s.resetGame);
  const cashOut = useLadyboyStore((s) => s.cashOut);
  const isAnimating = useLadyboyStore((s) => s.isAnimating);
  const setAnimating = useLadyboyStore((s) => s.setAnimating);
  const showWinner = useLadyboyStore((s) => s.showWinner);

  const { isMobile } = useMobileDetect();

  const canBet = useLadyboyStore(selectCanPlaceBet);

  const [showAutoplaySettings, setShowAutoplaySettings] = useState(false);

  const lastRunRef = useRef(0);
  const THROTTLE_MS = 600;

  const startGame = useCallback(async () => {
    console.log('[GameControls] startGame called');

    // Prevent clicks during animation
    if (isAnimating) {
      console.log('[GameControls] Animation in progress, blocking click');
      return;
    }

    // Don't start/continue a game while winner popup is showing
    if (useLadyboyStore.getState().showWinnerPopup) {
      console.log('[GameControls] Winner popup showing, blocking click');
      return;
    }

    const now = Date.now();

    // 🚫 Throttle
    if (now - lastRunRef.current < THROTTLE_MS) {
      console.log('[GameControls] Throttled');
      return;
    }
    lastRunRef.current = now;

    console.log('[GameControls] Game state:', {
      betAmount,
      balance,
      isGameInProgress,
      currentDoorIndex,
      hasRenderer: !!renderer,
      isAnimating,
    });

    if (
      betAmount == null ||
      balance == null ||
      betAmount <= 0 ||
      betAmount > balance
    ) {
      console.log('[GameControls] Validation failed');
      return;
    }

    try {
      // If game not in progress, start a new round (first click = "PLAY")
      if (!isGameInProgress) {
        console.log('[GameControls] Starting new round (PLAY)');
        // Deduct bet amount from balance
        setBalance(balance - betAmount);

        // Start the game round (sets isGameInProgress=true)
        startGameRound();
        console.log(
          '[GameControls] Game round started, isGameInProgress should now be true',
        );

        // Fall through to open the first door immediately
      }

      // Game is in progress, open next door
      console.log('[GameControls] Opening door, checking conditions');

      // Get fresh state from store (closure values may be stale during autoplay)
      const freshState = useLadyboyStore.getState();
      const freshDoorIndex = freshState.currentDoorIndex;

      console.log(
        '[GameControls] renderer:',
        !!renderer,
        'currentDoorIndex:',
        freshDoorIndex,
        'maxDoors:',
        DUMMY_GAME_RESULTS.length,
      );

      // Check auto-cashout BEFORE opening the next door
      const autoCashOutDoorValue = freshState.autoCashOutDoor;
      if (
        isAuto &&
        autoCashOutDoorValue != null &&
        freshDoorIndex >= autoCashOutDoorValue &&
        freshState.isGameInProgress
      ) {
        // Already opened enough doors — cash out without opening another
        const finalWinAmount = freshState.currentWinAmount;
        if (finalWinAmount > 0) {
          setBalance((balance || 0) + finalWinAmount);
          cashOut();
          setTimeout(() => {
            showWinner(finalWinAmount);
          }, 500);
        }
        decrementAutoplay();
        return;
      }

      if (renderer && freshDoorIndex < DUMMY_GAME_RESULTS.length) {
        console.log('[GameControls] Opening door', freshDoorIndex);
        const result = DUMMY_GAME_RESULTS[freshDoorIndex];
        const isWin = result?.isWin ?? false;
        console.log('[GameControls] Door result:', {
          doorIndex: freshDoorIndex,
          isWin,
        });

        // Set animating flag to prevent rapid clicks
        console.log('[GameControls] Setting isAnimating = true');
        setAnimating(true);

        // Open door with animation
        console.log('[GameControls] Calling renderer.openDoor');
        await renderer.openDoor(freshDoorIndex, isWin);
        console.log('[GameControls] renderer.openDoor completed');

        // Capture win amount BEFORE openNextDoor resets it on game completion
        const preOpenWinAmount = useLadyboyStore.getState().currentWinAmount;
        const isLastDoor = freshDoorIndex === DUMMY_GAME_RESULTS.length - 1;

        // Update store state (moves to next door and updates multiplier/winnings)
        openNextDoor(isWin);

        // Clear animating flag
        console.log('[GameControls] Setting isAnimating = false');
        setAnimating(false);

        // If won all doors, show winner popup
        if (isWin && isLastDoor) {
          // Use the win amount captured before openNextDoor cleared it
          const finalWinAmount = preOpenWinAmount;
          if (finalWinAmount > 0) {
            setBalance((balance || 0) + finalWinAmount);
            // Show winner popup
            setTimeout(() => {
              showWinner(finalWinAmount);
            }, 500);
          }
          // Round ended — decrement autoplay count
          if (isAuto) decrementAutoplay();
        } else if (!isWin) {
          // Lost - play tuktuk animation then reset game completely
          setAnimating(true);
          await renderer.playTuktukAnimation();
          setAnimating(false);
          resetGame();
          renderer.resetAllDoors();
          // Round ended — decrement autoplay count
          if (isAuto) decrementAutoplay();
        }
      } else {
        console.log(
          '[GameControls] Cannot open door - renderer or door index invalid',
        );
      }
    } catch (error) {
      console.error('[GameControls] Game error:', error);
      setAnimating(false); // Clear animation flag on error
      if (isAuto) stopAutoplay();
    }
  }, [
    isAuto,
    balance,
    betAmount,
    currentRisk,
    renderer,
    currentDoorIndex,
    openNextDoor,
    isGameInProgress,
    isAnimating,
    startGameRound,
    showWinner,
    resetGame,
    setBalance,
    setAnimating,
    client,
    decrementAutoplay,
    stopAutoplay,
  ]);

  const handleCashOut = useCallback(() => {
    // Get current win amount before cashing out
    const winAmount = useLadyboyStore.getState().currentWinAmount;

    if (winAmount > 0 && balance != null) {
      // Add winnings to balance
      setBalance(balance + winAmount);

      // Show winner popup
      showWinner(winAmount);
    }

    // Cash out and reset game
    cashOut();
  }, [balance, setBalance, cashOut, showWinner]);

  const handleBetClick = async () => {
    console.log('[GameControls] handleBetClick called, isAuto:', isAuto);
    if (isAuto) {
      stopAutoplay();
    } else {
      await startGame();
    }
  };

  const handleAutoplayClick = () => {
    if (isAuto) {
      stopAutoplay();
    } else {
      setShowAutoplaySettings(true);
    }
  };

  const incrementBet = () => {
    // Guard against null/undefined balance
    if (balance == null) return;

    const newAmount = Math.min(
      balance,
      GAME_SETTINGS.MAX_BET,
      betAmount + GAME_SETTINGS.BET_INCREMENT,
    );
    // Ensure we don't go below minimum
    setBetAmount(Math.max(GAME_SETTINGS.MIN_BET, newAmount));
  };

  const decrementBet = () => {
    const newAmount = Math.max(
      betAmount - GAME_SETTINGS.BET_INCREMENT,
      GAME_SETTINGS.MIN_BET,
    );

    setBetAmount(newAmount);
  };

  const setMaxBet = () => {
    // Guard against null/undefined balance
    if (balance == null) return;

    const maxBet = Math.min(balance, GAME_SETTINGS.MAX_BET);
    // Ensure we don't go below minimum
    setBetAmount(Math.max(GAME_SETTINGS.MIN_BET, maxBet));
  };

  // Finalize autoplay: once all plays are done and popup is dismissed, stop autoplay
  const showWinnerPopup = useLadyboyStore((s) => s.showWinnerPopup);

  useEffect(() => {
    if (isAuto && autoRemaining <= 0 && !showWinnerPopup && !isGameInProgress) {
      stopAutoplay();
    }
  }, [isAuto, autoRemaining, showWinnerPopup, isGameInProgress, stopAutoplay]);

  useEffect(() => {
    if (!isAuto) return;

    const interval = setInterval(() => {
      if (autoRemaining > 0) {
        startGame();
      }
    }, THROTTLE_MS * 1.5);

    return () => clearInterval(interval);
  }, [isAuto, autoRemaining, startGame]);

  return (
    <div className={styles.wrapper}>
      <div className={styles.leftContainer}>
        {/* RISK LEVEL */}
        {!isMobile && <RiskSelector disabled={!canBet || isGameInProgress} />}

        {/* GAME STATS */}
        {!isMobile && <GameStats />}
      </div>

      {!isMobile && (
        <div
          className={styles.centerContainer}
          style={{
            opacity: !canBet || isGameInProgress ? 0.2 : 1,
            pointerEvents: !canBet || isGameInProgress ? 'none' : 'auto',
          }}
        >
          <div className={styles.betAmountControls}>
            <button onClick={decrementBet} className={styles.adjustButton}>
              <SVGIcon name="minsIcon" />
            </button>
            <div className={styles.betAmountDisplay}>
              <label className={styles.label}>Bet Amount</label>
              <span className={styles.betAmountText}>
                ${betAmount.toFixed(2)}
              </span>
              <button onClick={setMaxBet} className={styles.maxButton}>
                MAX
              </button>
            </div>
            <button onClick={incrementBet} className={styles.adjustButton}>
              <SVGIcon name="plusIcon" />
            </button>
          </div>
        </div>
      )}

      <div className={styles.rightContainer}>
        {/* BET CONTROLS */}
        <BetControls
          onAutoplayClick={handleAutoplayClick}
          onBetClick={handleBetClick}
          onCashOut={handleCashOut}
        />

        {/* AUTOPLAY */}
        {!isGameInProgress && (
          <AutoplaySettings
            onStart={(plays, bet, risk, cashOutDoor) => {
              startAutoplay(plays, bet, risk, cashOutDoor);
              setShowAutoplaySettings(false);
            }}
            isOpen={showAutoplaySettings}
            onClose={() => setShowAutoplaySettings(false)}
          />
        )}
      </div>
      {isMobile && (
        <div className={styles.bottomContainer}>
          <GameStats />
        </div>
      )}
    </div>
  );
};
