import { useCallback, useEffect, useRef, useState } from 'react';

import { usePixiRenderer } from '@/context/PixiRendererContext';
import { COLORS, GAME_SETTINGS, RISK_LEVELS, RiskLevel } from '@/lib/constants';
import { selectCanPlaceBet, useLadyboyStore } from '@/store/useLadyboyStore';

import { GameEventType, RoundOutcome } from '@wtfstudios/game-client';
import {
  GameStats,
  RiskSelector,
  SVGIcon,
  useGameClient,
  useGameStore,
  useMobileDetect,
} from '@wtfstudios/game-ui';

import styles from './GameControls.module.css';
import AutoplaySettings from './autoplay-settings';
import BetControls from './bet-controls';
import MobileBetPopup from './mobile-bet-popup/MobileBetPopup';

export const GameControls = () => {
  const client = useGameClient();
  const renderer = usePixiRenderer();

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
  const requestSettlement = useLadyboyStore((s) => s.requestSettlement);
  const clearSettlement = useLadyboyStore((s) => s.clearSettlement);
  const setActiveRoundId = useLadyboyStore((s) => s.setActiveRoundId);

  const { isMobile } = useMobileDetect();

  const canBet = useLadyboyStore(selectCanPlaceBet);

  const [showAutoplaySettings, setShowAutoplaySettings] = useState(false);
  const showWinnerPopup = useLadyboyStore((s) => s.showWinnerPopup);
  const showMobileBet =
    isMobile &&
    !isGameInProgress &&
    !isAuto &&
    !showWinnerPopup &&
    !showAutoplaySettings;

  const lastRunRef = useRef(0);
  // Synchronous in-flight guard. State updates lag a tick, so a fast
  // second click before React re-renders could re-enter startGame and
  // trigger a duplicate placeBet — this ref blocks that path immediately.
  const inFlightRef = useRef(false);
  const THROTTLE_MS = 600;

  const startGame = useCallback(async () => {
    if (inFlightRef.current) return;

    if (isAnimating) return;

    if (useLadyboyStore.getState().showWinnerPopup) return;

    if (useLadyboyStore.getState().pendingSettlement) return;

    const now = Date.now();
    if (now - lastRunRef.current < THROTTLE_MS) return;
    lastRunRef.current = now;

    if (
      betAmount == null ||
      balance == null ||
      betAmount <= 0 ||
      betAmount > balance
    ) {
      return;
    }

    inFlightRef.current = true;
    try {
      // If game not in progress, start a new round (first click = "PLAY")
      if (!isGameInProgress) {
        const response = await client.placeBet({ amount: betAmount });
        setBalance(response.balance);
        setActiveRoundId(response.round_id);

        startGameRound();
      }

      const freshState = useLadyboyStore.getState();
      const freshDoorIndex = freshState.currentDoorIndex;
      const totalDoors = freshState.doors.length;

      // Auto-cashout check before opening next door
      const autoCashOutDoorValue = freshState.autoCashOutDoor;
      if (
        isAuto &&
        autoCashOutDoorValue != null &&
        freshDoorIndex >= autoCashOutDoorValue &&
        freshState.isGameInProgress
      ) {
        const roundId = freshState.activeRoundId;
        if (roundId) {
          try {
            await client.trackEvent({
              round_id: roundId,
              event_type: GameEventType.CASHOUT,
            });
            cashOut();
            requestSettlement(roundId, 'cashout');
            // Reset round/UI state immediately. cashOut() doesn't clear
            // currentDoorIndex/doors/activeRoundId, so without this the
            // next round would resume from a non-zero door index and
            // skip sending risk_level on step 1.
            resetGame();
            renderer?.resetAllDoors();
          } catch (cashoutErr) {
            console.error(
              '[GameControls] Auto cashout request failed:',
              cashoutErr,
            );
            setAnimating(false);
            stopAutoplay();
            if (renderer) renderer.isAutoMode = false;
            clearSettlement();
            resetGame();
            return;
          }
        }
        decrementAutoplay();
        return;
      }

      if (renderer && freshDoorIndex < totalDoors) {
        setAnimating(true);

        const roundId = freshState.activeRoundId;
        if (!roundId) {
          console.error('[GameControls] No active round ID');
          setAnimating(false);
          return;
        }

        const trackData: Record<string, unknown> = {};
        // First step needs risk_level; subsequent steps use stored value
        if (freshDoorIndex === 0) {
          trackData.risk_level = currentRisk.toUpperCase();
        }

        const eventResponse = await client.trackEvent({
          round_id: roundId,
          event_type: GameEventType.LADYBOY_PLAY,
          data: trackData,
        });

        const isCrash =
          eventResponse.round_results?.outcome === RoundOutcome.CRASH;
        const isWin = !isCrash;

        await renderer.openDoor(freshDoorIndex, isWin);

        const isLastDoor =
          freshDoorIndex === totalDoors - 1 || eventResponse.is_round_closed;

        openNextDoor(isWin);

        setAnimating(false);

        if (isWin && isLastDoor) {
          resetGame();
          renderer.resetAllDoors();
          requestSettlement(roundId, 'win');
          if (isAuto) decrementAutoplay();
        } else if (!isWin) {
          requestSettlement(roundId, 'crash');

          setAnimating(true);
          await renderer.playTuktukAnimation();
          setAnimating(false);
          resetGame();
          renderer.resetAllDoors();
          if (isAuto) decrementAutoplay();
        }
      }
    } catch (error) {
      console.error('[GameControls] Game error:', error);
      setAnimating(false);
      if (isAuto) {
        stopAutoplay();
        if (renderer) renderer.isAutoMode = false;
      }
    } finally {
      inFlightRef.current = false;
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
    requestSettlement,
    clearSettlement,
    cashOut,
    resetGame,
    setBalance,
    setAnimating,
    setActiveRoundId,
    client,
    decrementAutoplay,
    stopAutoplay,
  ]);

  const handleCashOut = useCallback(async () => {
    const roundId = useLadyboyStore.getState().activeRoundId;
    if (!roundId) return;

    try {
      await client.trackEvent({
        round_id: roundId,
        event_type: GameEventType.CASHOUT,
      });

      cashOut();
      requestSettlement(roundId, 'cashout');
      // Manual cashout ends the current round. Reset round/UI state
      // immediately so a subsequent round cannot reuse stale doors,
      // currentDoorIndex, or activeRoundId.
      resetGame();
      renderer?.resetAllDoors();
    } catch (error) {
      // Cashout request failed — the round is still open server-side, but
      // the user is stuck. Reset UI state, stop autoplay if active, and
      // clear any pending settlement so the round-manager doesn't retry
      // on stale state.
      console.error('[GameControls] Cashout failed:', error);
      setAnimating(false);
      if (useLadyboyStore.getState().isAuto) {
        stopAutoplay();
        if (renderer) renderer.isAutoMode = false;
      }
      clearSettlement();
      resetGame();
    }
  }, [
    client,
    cashOut,
    requestSettlement,
    setAnimating,
    stopAutoplay,
    renderer,
    clearSettlement,
    resetGame,
  ]);

  const handleBetClick = async () => {
    if (isAuto) {
      stopAutoplay();
      if (renderer) renderer.isAutoMode = false;
    } else {
      await startGame();
    }
  };

  const handleAutoplayClick = () => {
    if (isAuto) {
      stopAutoplay();
      if (renderer) renderer.isAutoMode = false;
    } else {
      setShowAutoplaySettings(true);
    }
  };

  const incrementBet = () => {
    if (balance == null) return;

    const newAmount = Math.min(
      balance,
      GAME_SETTINGS.MAX_BET,
      betAmount + GAME_SETTINGS.BET_INCREMENT,
    );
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
    if (balance == null) return;

    const maxBet = Math.min(balance, GAME_SETTINGS.MAX_BET);
    setBetAmount(Math.max(GAME_SETTINGS.MIN_BET, maxBet));
  };

  // Finalize autoplay: once all plays are done and popup is dismissed, stop autoplay
  useEffect(() => {
    if (isAuto && autoRemaining <= 0 && !showWinnerPopup && !isGameInProgress) {
      stopAutoplay();
      if (renderer) renderer.isAutoMode = false;
    }
  }, [
    isAuto,
    autoRemaining,
    showWinnerPopup,
    isGameInProgress,
    stopAutoplay,
    renderer,
  ]);

  useEffect(() => {
    if (!isAuto) return;

    const autoInterval = THROTTLE_MS * 1.5;
    const interval = setInterval(() => {
      if (autoRemaining > 0) {
        startGame();
      }
    }, autoInterval);

    return () => clearInterval(interval);
  }, [isAuto, autoRemaining, startGame]);

  return (
    <div className={styles.wrapper}>
      <div className={styles.leftContainer}>
        {/* RISK LEVEL */}
        {!isMobile && (
          <RiskSelector
            currentRisk={currentRisk}
            onRiskChange={(r) =>
              useLadyboyStore.getState().setRisk(r as RiskLevel)
            }
            riskLevels={[...RISK_LEVELS]}
            colors={COLORS}
            label="DIFFICULTY"
            disabled={!canBet || isGameInProgress}
          />
        )}

        {/* GAME STATS */}
        {!isMobile && <GameStats betAmount={betAmount} />}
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
              if (renderer) renderer.isAutoMode = true;
              setShowAutoplaySettings(false);
            }}
            isOpen={showAutoplaySettings}
            onClose={() => setShowAutoplaySettings(false)}
          />
        )}
      </div>
      {isMobile && (
        <div className={styles.bottomContainer}>
          <GameStats betAmount={betAmount} />
        </div>
      )}

      {showMobileBet && (
        <MobileBetPopup
          onPlay={async () => {
            await startGame();
          }}
          onAutoplayClick={() => setShowAutoplaySettings(true)}
        />
      )}
    </div>
  );
};
