'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import * as PIXI from 'pixi.js';
import { useBonusMode } from '@/hooks/useBonusMode';
import { useGameTextures } from '@/hooks/useGameTextures';
import {
  BONUS_ANIMATION_RANGES,
  BONUS_MODE,
  GAME_SETTINGS,
} from '@/lib/constants';
import { generateOutcome, getBonusAnimationType } from '@/lib/gameLogic';
import { RiskLevel } from '@/lib/pixiTypes';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import { useGameClient, useGameStore } from '@wtfstudios/game-ui';

import GameCanvasPixi from './LegacyCanvas';
import BetControls from './LegacyControls';
import {
  BootyCallOverlay,
  PlungerRushOverlay,
  TurdTimeOverlay,
} from './bonus-overlays';
import PhoneInHandAnimation from './bonus-overlays/PhoneInHandOverlay';
import WeeeBonusOverlay from './bonus-overlays/WeeBonusOverlay';
import AutoplaySettings from './game-controls/autoplay-settings';
import GameStats from './game-controls/game-stats';
import RiskSelector from './game-controls/risk-selector';
import { NotificationArea } from './notification-area';
import SettingsSidebar from './settings-sidebar/SettingsSidebar';

export default function GameScreenPixi() {
  // Use custom hooks for texture loading
  const {
    staticTextures,
    itemTextures,
    pooTexture,
    pooWaterTexture,
    peeWaterTexture,
    peeStreamTextures,
    phoneTexture,
    phoneWaterTexture,
    plungerTexture,
    plungerSuccessTexture,
    plungerWaterTexture,
  } = useGameTextures();

  const { addNotification } = useNotificationStore();

  // UI State
  const [showAutoplaySettings, setShowAutoplaySettings] = useState(false);
  const [showPhoneInHand, setShowPhoneInHand] = useState(false);

  // Game State
  const [currentRisk] = useState<RiskLevel>('low');

  // Event-driven triggers
  const [triggerNewItem, setTriggerNewItem] = useState<{
    id: string;
    texture: PIXI.Texture;
    outcome: number;
    betAmount: number;
    maxRadius: number;
    isPoo?: boolean;
    isPhone?: boolean;
  } | null>(null);

  // Display State
  const [lastWinMultiplier, setLastWinMultiplier] = useState(1.0);
  const [hasPlacedFirstBet, setHasPlacedFirstBet] = useState(false);
  const [maxRadius, setMaxRadius] = useState(0);
  const client = useGameClient();
  const { balance, setBalance } = useGameStore();
  const {
    betAmount,
    isAuto,
    stopAutoplay,
    autoRemaining,
    decrementAutoplay,
    startAutoplay,
  } = useFlushStore();

  // Bonus mode logic with custom hook
  const bonusMode = useBonusMode((outcome: number, betAmountParam: number) => {
    setLastWinMultiplier(outcome);
    const winAmount = betAmountParam * outcome;
    setBalance((balance ?? 0) + winAmount);
    addNotification({ multiplier: outcome, winAmount });
  });

  const {
    showTurdTime,
    isPooMode,
    showPooVisuals,
    showWeeeBonus,
    isPeeMode,
    showPeeVisuals,
    showBootyCall,
    isPhoneMode,
    showPhoneVisuals,
    showPlungerRush,
    isPlungerMode,
    showPlungerVisuals,
    triggerPooBonus,
    startPooMode,
    handlePooFinished,
    triggerPeeBonus,
    startPeeMode,
    handlePeeFinished,
    triggerPhoneBonus,
    startPhoneMode,
    handlePhoneFinished,
    triggerPlungerBonus,
    startPlungerMode,
    handlePlungerFinished,
  } = bonusMode;

  // Loading complete when textures are loaded
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // IFRAME ZOOM: Proportional scale-down for small screens / small iframes
  const updateGameScale = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    // Use visualViewport when available (more accurate inside iframes)
    const windowWidth = window.visualViewport?.width ?? window.innerWidth;
    const windowHeight = window.visualViewport?.height ?? window.innerHeight;

    // Base design size (comfortable mobile layout)
    const BASE_WIDTH = 400;
    const BASE_HEIGHT = 700;

    const widthRatio = windowWidth / BASE_WIDTH;
    const heightRatio = windowHeight / BASE_HEIGHT;

    // Use the smaller ratio so nothing is ever clipped
    const rawZoom = Math.min(widthRatio, heightRatio);

    // Only scale DOWN (not up), minimum 0.35 to stay usable
    const zoomLevel = parseFloat(
      Math.min(1, Math.max(0.35, rawZoom)).toFixed(2),
    );

    const inverseZoom = 1 / zoomLevel;

    if (zoomLevel < 1) {
      // Scale the container UP in px so its logical size matches the base design,
      // then CSS transform shrinks it visually back into the viewport.
      container.style.width = `${Math.round(windowWidth * inverseZoom)}px`;
      container.style.height = `${Math.round(windowHeight * inverseZoom)}px`;
      container.style.transform = `scale(${zoomLevel})`;
      container.style.transformOrigin = '0 0';
    } else {
      // Full size – reset to Tailwind-managed dimensions
      container.style.width = '';
      container.style.height = '';
      container.style.transform = 'none';
      container.style.transformOrigin = 'center center';
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => updateGameScale(), 100);

    window.addEventListener('resize', updateGameScale);
    window.visualViewport?.addEventListener('resize', updateGameScale);

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'FULLSCREEN_CHANGE') {
        setTimeout(() => updateGameScale(), 50);
        setTimeout(() => updateGameScale(), 500);
      }
    };
    window.addEventListener('message', handleMessage);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateGameScale);
      window.visualViewport?.removeEventListener('resize', updateGameScale);
      window.removeEventListener('message', handleMessage);
    };
  }, [updateGameScale]);

  // 1. RESIZE HANDLER
  useEffect(() => {
    const updateMaxRadius = () => {
      const minDimension = Math.min(
        window.innerWidth * 0.5,
        window.innerHeight * 0.5,
      );
      setMaxRadius(minDimension * GAME_SETTINGS.BOWL_RADIUS_MULTIPLIER);
    };
    updateMaxRadius();
    window.addEventListener('resize', updateMaxRadius);
    return () => window.removeEventListener('resize', updateMaxRadius);
  }, []);

  // 3. Audio Cleanup
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleTurdTimeComplete = useCallback(() => {
    // Start POO mode (sets isPooMode and showPooVisuals)
    startPooMode();

    // Trigger the actual POO game
    const outcome = generateOutcome(currentRisk);
    const texture = pooTexture || PIXI.Texture.EMPTY;

    setTriggerNewItem({
      id: Date.now().toString(),
      texture,
      outcome,
      betAmount,
      maxRadius,
      isPoo: true,
    });

    if (isAuto && autoRemaining > 0) {
      decrementAutoplay();
    }
  }, [
    startPooMode,
    betAmount,
    currentRisk,
    maxRadius,
    pooTexture,
    isAuto,
    autoRemaining,
    stopAutoplay,
  ]);

  const handleWeeeBonusComplete = useCallback(() => {
    // Start PEE mode (sets isPeeMode and showPeeVisuals)
    startPeeMode();

    // Note: No item is created - the stream animation will handle the win

    if (isAuto && autoRemaining > 0) {
      decrementAutoplay();
    }
  }, [startPeeMode, isAuto, autoRemaining, stopAutoplay]);

  const handleBootyCallComplete = useCallback(() => {
    // Start PHONE mode showing hand animation
    startPhoneMode();
    setShowPhoneInHand(true);

    if (isAuto && autoRemaining > 0) {
      decrementAutoplay();
    }
  }, [startPhoneMode, isAuto, autoRemaining, stopAutoplay]);

  const handlePhoneInHandComplete = useCallback(() => {
    // Hand animation complete, now flush the phone item
    //setShowPhoneInHand(false)

    // Generate outcome within phone range based on risk level
    const phoneRanges = BONUS_ANIMATION_RANGES[currentRisk];
    const phoneRange =
      'phone' in phoneRanges ? phoneRanges.phone : { min: 30, max: 50 };
    const outcome =
      phoneRange.min + Math.random() * (phoneRange.max - phoneRange.min);

    const texture = phoneTexture || PIXI.Texture.EMPTY;

    setTriggerNewItem({
      id: Date.now().toString(),
      texture,
      outcome: parseFloat(outcome.toFixed(2)),
      betAmount,
      maxRadius,
      isPhone: true,
    });

    setTimeout(() => {
      setShowPhoneInHand(false);
    }, 700);
  }, [currentRisk, betAmount, maxRadius, phoneTexture]);

  const handlePlungerRushComplete = useCallback(() => {
    // Start PLUNGER mode after logo animation
    startPlungerMode();

    if (isAuto && autoRemaining > 0) {
      decrementAutoplay();
    }
  }, [startPlungerMode, isAuto, autoRemaining, stopAutoplay]);

  const startGame = useCallback(async () => {
    // Prevent starting new game during bonus modes
    if (
      showTurdTime ||
      isPooMode ||
      showWeeeBonus ||
      isPeeMode ||
      showBootyCall ||
      isPhoneMode ||
      showPlungerRush ||
      isPlungerMode
    )
      return;

    if (isNaN(betAmount) || betAmount <= 0 || !balance) return;
    if (betAmount > balance) {
      stopAutoplay();
      return;
    }
    const response = await client.placeBet({ amount: betAmount });
    const trackResponse = await client.trackEvent({
      round_id: response.round_id,
      event_type: 'FLUSH_EVENT',
    });
    setBalance(response.balance);

    setHasPlacedFirstBet(true);
    const outcome = trackResponse.round_results?.multiplier ?? 0;

    // Determine bonus animation based on multiplier and risk level
    const bonusType = getBonusAnimationType(outcome, currentRisk);

    if (bonusType === 'plunger') {
      // Trigger PLUNGER mode
      if (audioRef.current) {
        audioRef.current.pause();
      }
      triggerPlungerBonus();
      return;
    }

    if (bonusType === 'phone') {
      // Trigger PHONE mode
      if (audioRef.current) {
        audioRef.current.pause();
      }
      triggerPhoneBonus();
      return;
    }

    if (bonusType === 'poo') {
      // Trigger POO mode
      if (audioRef.current) {
        audioRef.current.pause();
      }
      triggerPooBonus();
      return;
    }

    if (bonusType === 'pee') {
      // Trigger PEE mode
      if (audioRef.current) {
        audioRef.current.pause();
      }
      triggerPeeBonus();
      return;
    }

    // Use POO texture if in POO mode, PHONE texture if in PHONE mode
    const texture =
      isPooMode && pooTexture
        ? pooTexture
        : isPhoneMode && phoneTexture
          ? phoneTexture
          : itemTextures.length > 0
            ? itemTextures[Math.floor(Math.random() * itemTextures.length)]
            : PIXI.Texture.EMPTY;

    setTriggerNewItem({
      id: Date.now().toString(),
      texture,
      outcome,
      betAmount,
      maxRadius,
      isPoo: isPooMode,
      isPhone: isPhoneMode,
    });

    if (isAuto && autoRemaining > 0) {
      decrementAutoplay();
    }
  }, [
    betAmount,
    balance,
    currentRisk,
    maxRadius,
    itemTextures,
    isAuto,
    autoRemaining,
    stopAutoplay,
    isPooMode,
    pooTexture,
    showTurdTime,
    isPeeMode,
    showWeeeBonus,
    triggerPooBonus,
    triggerPeeBonus,
    showBootyCall,
    isPhoneMode,
    triggerPhoneBonus,
    phoneTexture,
    showPlungerRush,
    isPlungerMode,
    triggerPlungerBonus,
  ]);

  const finishRound = useCallback(
    async (outcome: number, betAmountParam: number, isPooRound?: boolean) => {
      // POO rounds are now handled by useBonusMode hook
      if (isPooRound) {
        handlePooFinished(outcome, betAmountParam);
        // Resume background music after hook handles everything
        setTimeout(() => {
          if (audioRef.current) {
            audioRef.current.play();
          }
        }, BONUS_MODE.WINNER_DISPLAY_DURATION);
        return;
      }

      // Regular rounds
      setLastWinMultiplier(outcome);
      const winAmount = betAmountParam * outcome;
      const response = await client.getBalance();
      setBalance(response.balance);
      addNotification({ multiplier: outcome, winAmount });
    },
    [handlePooFinished, addNotification],
  );

  const finishPeeRound = useCallback(
    (outcome: number, betAmountParam: number) => {
      handlePeeFinished(outcome, betAmountParam);
      // Resume background music after hook handles everything
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.play();
        }
      }, BONUS_MODE.WINNER_DISPLAY_DURATION);
    },
    [handlePeeFinished],
  );

  const finishPhoneRound = useCallback(
    (outcome: number, betAmountParam: number) => {
      handlePhoneFinished(outcome, betAmountParam);
      // Resume background music after hook handles everything
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.play();
        }
      }, BONUS_MODE.WINNER_DISPLAY_DURATION);
    },
    [handlePhoneFinished],
  );

  // --- RENDERING ---
  const handleBetClick = async (betAmount: number) => {
    if (isAuto) {
      stopAutoplay();
    } else {
      startGame();
    }
  };

  const handleAutoplayClick = () => {
    if (isAuto) {
      stopAutoplay();
    } else {
      setShowAutoplaySettings(true);
    }
  };

  useEffect(() => {
    if (!isAuto) return;

    if (autoRemaining > 0) {
      (async () => {
        await startGame();
      })();
    }
  }, [isAuto, autoRemaining]);

  // Single persistent outer wrapper — containerRef lives here so the zoom
  // transform is always in the DOM, even during the loading screen.
  return (
    <div className="relative w-full h-full">
      <NotificationArea />
      <SettingsSidebar />
      {/* <FlushCanvas activeRounds={activeRounds} completeRound={finishRound} /> */}
      <GameCanvasPixi
        currentRisk={currentRisk}
        lastWinMultiplier={lastWinMultiplier}
        hasPlacedFirstBet={hasPlacedFirstBet}
        triggerNewItem={triggerNewItem}
        onItemFinished={finishRound}
        staticTextures={staticTextures}
        isPooMode={showPooVisuals}
        pooWaterTexture={pooWaterTexture}
        isPeeMode={showPeeVisuals}
        peeWaterTexture={peeWaterTexture}
        peeStreamTextures={peeStreamTextures}
        betAmount={betAmount}
        onPeeFinished={finishPeeRound}
        isPhoneMode={showPhoneVisuals}
        phoneWaterTexture={phoneWaterTexture}
        onPhoneFinished={finishPhoneRound}
        isPlungerMode={showPlungerVisuals}
        plungerTexture={plungerTexture}
        plungerSuccessTexture={plungerSuccessTexture}
        plungerWaterTexture={plungerWaterTexture}
        onPlungerFinished={handlePlungerFinished}
      />

      {/* OVERLAY: TURD TIME ANIMATION */}
      {showTurdTime && (
        <TurdTimeOverlay onAnimationComplete={handleTurdTimeComplete} />
      )}

      {/* OVERLAY: WEEE BONUS ANIMATION */}
      {showWeeeBonus && (
        <WeeeBonusOverlay onAnimationComplete={handleWeeeBonusComplete} />
      )}

      {/* OVERLAY: BOOTY CALL ANIMATION */}
      {showBootyCall && (
        <BootyCallOverlay onAnimationComplete={handleBootyCallComplete} />
      )}

      {/* OVERLAY: PLUNGER RUSH ANIMATION */}
      {showPlungerRush && (
        <PlungerRushOverlay onAnimationComplete={handlePlungerRushComplete} />
      )}

      {/* OVERLAY: PHONE IN HAND ANIMATION */}
      {showPhoneInHand && (
        <PhoneInHandAnimation onSequenceComplete={handlePhoneInHandComplete} />
      )}

      <div
        style={{
          position: 'fixed',
          padding: '1rem',
          bottom: 0,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          zIndex: 50,
        }}
      >
        {/* Left: Risk and Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <RiskSelector />
          <GameStats />
        </div>

        {/* Right: Bet Controls */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            alignItems: 'flex-end',
          }}
        >
          <BetControls
            onBetClick={handleBetClick}
            onAutoplayClick={handleAutoplayClick}
            disabled={
              showTurdTime ||
              isPooMode ||
              showWeeeBonus ||
              isPeeMode ||
              showBootyCall ||
              isPhoneMode ||
              showPlungerRush ||
              isPlungerMode
            }
            isPooMode={showTurdTime || isPooMode}
            isPeeMode={showWeeeBonus || isPeeMode}
            isPhoneMode={showBootyCall || isPhoneMode}
            isPlungerMode={showPlungerRush || isPlungerMode}
          />
        </div>
      </div>
      <AutoplaySettings
        onStart={(plays, bet, risk) => {
          startAutoplay(plays, bet, risk);
          setShowAutoplaySettings(false);
        }}
        isOpen={showAutoplaySettings}
        onClose={() => setShowAutoplaySettings(false)}
      />
    </div>
  );
}
