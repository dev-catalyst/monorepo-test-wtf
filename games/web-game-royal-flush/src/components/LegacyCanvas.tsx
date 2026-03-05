import { useEffect, useRef, useState } from 'react';

import * as PIXI from 'pixi.js';
import { useGameAudio } from '@/hooks/useGameAudio';
import { useMobileDetect } from '@/hooks/useMobileDetect';
import {
  ANIMATION,
  BONUS_ANIMATION_RANGES,
  BONUS_MODE,
  COLORS,
  SOUNDS,
} from '@/lib/constants';
import { generateVisualOutcome } from '@/lib/gameLogic';
import { PixiGameRenderer } from '@/lib/pixiRenderUtils';
import { PixiFloater, PixiParticle, RiskLevel } from '@/lib/pixiTypes';

interface GameCanvasPixiProps {
  currentRisk: RiskLevel;
  lastWinMultiplier: number;
  hasPlacedFirstBet: boolean;
  triggerNewItem?: {
    id: string;
    texture: PIXI.Texture;
    outcome: number;
    betAmount: number;
    maxRadius: number;
    isPoo?: boolean;
    isPhone?: boolean;
  } | null;
  onItemFinished?: (
    outcome: number,
    betAmount: number,
    isPooRound?: boolean,
    isPhoneRound?: boolean,
  ) => void;
  staticTextures: {
    bg: PIXI.Texture | null;
    seat: PIXI.Texture | null;
    water: PIXI.Texture | null;
  };
  isPooMode?: boolean;
  pooWaterTexture?: PIXI.Texture | null;
  isPeeMode?: boolean;
  peeWaterTexture?: PIXI.Texture | null;
  peeStreamTextures?: PIXI.Texture[];
  isPhoneMode?: boolean;
  phoneWaterTexture?: PIXI.Texture | null;
  phoneInHandTextures?: PIXI.Texture[];
  showPhoneInHand?: boolean;
  isPlungerMode?: boolean;
  plungerWaterTexture?: PIXI.Texture | null;
  plungerTexture?: PIXI.Texture | null;
  plungerSuccessTexture?: PIXI.Texture | null;
  betAmount?: number;
  onPeeFinished?: (outcome: number, betAmount: number) => void;
  onPhoneFinished?: (outcome: number, betAmount: number) => void;
  onPlungerFinished?: (outcome: number, betAmount: number) => void;
  backendMultiplier?: number | null; // Multiplier from backend math model (when available)
}

export default function GameCanvasPixi({
  currentRisk,
  lastWinMultiplier,
  hasPlacedFirstBet,
  triggerNewItem,
  onItemFinished,
  staticTextures,
  isPooMode = false,
  pooWaterTexture = null,
  isPeeMode = false,
  peeWaterTexture = null,
  peeStreamTextures = [],
  isPhoneMode = false,
  phoneWaterTexture = null,
  phoneInHandTextures = [],
  showPhoneInHand = false,
  isPlungerMode = false,
  plungerWaterTexture = null,
  plungerTexture = null,
  plungerSuccessTexture = null,
  betAmount = 0,
  onPeeFinished,
  onPhoneFinished,
  onPlungerFinished,
  backendMultiplier = null,
}: GameCanvasPixiProps) {
  const { isMobile } = useMobileDetect();
  const containerRef = useRef<HTMLDivElement>(null);

  // Refs for Pixi instance
  const pixiAppRef = useRef<PIXI.Application | null>(null);
  const rendererRef = useRef<PixiGameRenderer | null>(null);

  // Game Logic Refs
  const displayMultiplierRef = useRef(1.0);
  const lastMultiplierUpdateRef = useRef(0);
  const processedBetIds = useRef<Set<string>>(new Set());
  const activeItemsRef = useRef<PixiFloater[]>([]);
  const particlesRef = useRef<PixiParticle[]>([]);
  const pooResultRef = useRef<{ outcome: number; betAmount: number } | null>(
    null,
  );

  // PEE stream animation state
  const peeStreamRef = useRef<PIXI.Sprite | null>(null);
  const peeAnimationStateRef = useRef<{
    angle: number;
    flowAngle: number;
    swingSpeed: number;
    swingAmplitude: number;
    flowWobble: number;
    directionBias: number;
    baseHeight: number;
    animationStartTime: number;
  } | null>(null);
  const peeResultRef = useRef<{ outcome: number; betAmount: number } | null>(
    null,
  );
  const peeHitCenterRef = useRef(false);

  // PHONE bonus animation state
  const phoneResultRef = useRef<{ outcome: number; betAmount: number } | null>(
    null,
  );
  const phoneItemFinishedRef = useRef(false);

  // PLUNGER bonus animation state
  const plungerSpriteRef = useRef<PIXI.Sprite | null>(null);
  const plungerAnimationStateRef = useRef<{
    angle: number;
    flowAngle: number;
    swingSpeed: number;
    swingAmplitude: number;
    flowWobble: number;
    directionBias: number;
    baseHeight: number;
    animationStartTime: number;
    phase: 'approach' | 'plunged' | 'pullout' | 'finished';
    phaseSwitchTime: number;
    isSuccess: boolean;
    currentSpinSpeed: number;
  } | null>(null);
  const plungerResultRef = useRef<{
    outcome: number;
    betAmount: number;
  } | null>(null);
  const plungerHitCenterRef = useRef(false);
  const plungerSuckerSoundPlayedRef = useRef(false);

  // Use custom audio hooks
  const flushSound = useGameAudio(SOUNDS.FLUSH_SOUND, {
    volume: 0.5,
    loop: true,
  });
  const hitSound = useGameAudio(SOUNDS.HIT_SOUND, { volume: 0.7, loop: false });
  const plungerSuckerSound = useGameAudio(SOUNDS.TOILET_SUCKER_PLUNGER, {
    volume: 0.7,
    loop: false,
  });

  const [isReady, setIsReady] = useState(false);

  // 1. INITIALIZATION EFFECT
  // Removed 'isMobile' from dependencies so it doesn't re-init on rotation
  useEffect(() => {
    if (!containerRef.current) return;
    if (pixiAppRef.current) return; // Prevent double init

    let mounted = true;

    const initApp = async () => {
      const app = new PIXI.Application();
      if (!containerRef.current) return;

      // Guard: Ensure textures exist
      if (!staticTextures.bg || !staticTextures.seat || !staticTextures.water) {
        return;
      }

      await app.init({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
        backgroundColor: 0x000000,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });

      if (!mounted || !containerRef.current) {
        app.destroy(true);
        return;
      }

      app.canvas.id = 'pixi-canvas';
      containerRef.current.appendChild(app.canvas);
      pixiAppRef.current = app;

      const renderer = new PixiGameRenderer(app);
      rendererRef.current = renderer;

      // Load Assets
      renderer.loadBackgroundImage(staticTextures.bg);
      renderer.loadToiletSeat(staticTextures.seat);
      renderer.loadWaterImage(staticTextures.water);

      // Initial Resize Call
      renderer.resize(isMobile);

      app.ticker.add(() => {
        if (!rendererRef.current) return;
        const centerX = app.screen.width / 2;
        const centerY = app.screen.height / 2;
        rendererRef.current.drawBowl(centerX, centerY);
      });

      if (mounted) {
        setIsReady(true);
      }
    };

    initApp();

    // Cleanup
    return () => {
      mounted = false;

      if (rendererRef.current) {
        if (rendererRef.current.particleTexture) {
          // Wrap in try-catch to prevent errors if already destroyed
          rendererRef.current.particleTexture.destroy(true);
        }
        rendererRef.current.destroy();
        rendererRef.current = null;
      }

      if (pixiAppRef.current) {
        const container = containerRef.current;
        if (container && pixiAppRef.current.canvas.parentNode) {
          container.removeChild(pixiAppRef.current.canvas);
        }
        // Wrap destroy in try-catch for safety during hot-reloads
        pixiAppRef.current.destroy(true, { children: true, texture: false });
        pixiAppRef.current = null;
      }
    };
  }, [staticTextures]); // REMOVED isMobile from here

  // 2. RESIZE HANDLER
  // This handles the rotation updates without destroying the app
  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current;
      const app = pixiAppRef.current;
      const renderer = rendererRef.current;

      // SAFETY CHECK: Ensure App and Renderer exist before resizing
      if (!container || !app || !renderer || !app.renderer) return;

      try {
        app.renderer.resize(container.clientWidth, container.clientHeight);
        renderer.resize(isMobile); // Pass the new isMobile state here
      } catch (error) {
        console.warn('Resize skipped due to context loss', error);
      }
    };

    // Debounce to prevent crash during rapid layout shifts
    let resizeTimer: NodeJS.Timeout;
    const debouncedResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(handleResize, 50);
    };

    // Initial check
    handleResize();

    window.addEventListener('resize', debouncedResize);
    window.addEventListener('orientationchange', debouncedResize);

    return () => {
      window.removeEventListener('resize', debouncedResize);
      window.removeEventListener('orientationchange', debouncedResize);
      clearTimeout(resizeTimer);
    };
  }, [isMobile]); // This effect depends on isMobile and handles the logic

  // 3. POO MODE WATER TEXTURE SWITCH
  useEffect(() => {
    if (!rendererRef.current) return;

    if (isPooMode && pooWaterTexture) {
      // Switch to POO water
      rendererRef.current.loadWaterImage(pooWaterTexture);
    } else if (!isPooMode && staticTextures.water) {
      // Switch back to normal water after display duration
      // Use a longer delay to ensure winner display stays visible
      const timer = setTimeout(() => {
        if (rendererRef.current && staticTextures.water) {
          rendererRef.current.loadWaterImage(staticTextures.water);
        }
        // Clear POO result only after winner display duration
        pooResultRef.current = null;
      }, 100); // Small delay to ensure smooth transition

      return () => clearTimeout(timer);
    }
    return;
  }, [isPooMode, pooWaterTexture, staticTextures.water]);

  // 3B. PEE MODE WATER TEXTURE SWITCH
  useEffect(() => {
    if (!rendererRef.current) return;

    if (isPeeMode && peeWaterTexture) {
      // Switch to PEE water
      rendererRef.current.loadWaterImage(peeWaterTexture);
    } else if (!isPeeMode && staticTextures.water) {
      // Switch back to normal water after display duration
      const timer = setTimeout(() => {
        if (rendererRef.current && staticTextures.water) {
          rendererRef.current.loadWaterImage(staticTextures.water);
        }
        // Clear PEE result only after winner display duration
        peeResultRef.current = null;
      }, 100);

      return () => {
        clearTimeout(timer);
      };
    }
    return;
  }, [isPeeMode, peeWaterTexture, staticTextures.water]);

  // 3C. PHONE MODE WATER TEXTURE SWITCH
  useEffect(() => {
    if (!rendererRef.current) return;

    if (isPhoneMode && phoneWaterTexture) {
      // Switch to PHONE water (purple)
      rendererRef.current.loadWaterImage(phoneWaterTexture);
    } else if (!isPhoneMode && staticTextures.water) {
      // Switch back to normal water after display duration
      const timer = setTimeout(() => {
        if (rendererRef.current && staticTextures.water) {
          rendererRef.current.loadWaterImage(staticTextures.water);
        }
        // Clear PHONE result only after winner display duration
        phoneResultRef.current = null;
      }, 100);

      return () => clearTimeout(timer);
    }
    return;
  }, [isPhoneMode, phoneWaterTexture, staticTextures.water]);

  // PLUNGER Water Texture Switch
  useEffect(() => {
    if (!rendererRef.current) return;

    if (isPlungerMode && plungerWaterTexture) {
      // Switch to PLUNGER water (orange)
      rendererRef.current.loadWaterImage(plungerWaterTexture);
    } else if (!isPlungerMode && staticTextures.water) {
      // Switch back to normal water after display duration
      const timer = setTimeout(() => {
        if (rendererRef.current && staticTextures.water) {
          rendererRef.current.loadWaterImage(staticTextures.water);
        }
        // Clear PLUNGER result only after winner display duration
        plungerResultRef.current = null;

        // Clean up plunger sprite when mode ends
        if (plungerSpriteRef.current && rendererRef.current) {
          rendererRef.current.particlesContainer.removeChild(
            plungerSpriteRef.current,
          );
          plungerSpriteRef.current.destroy();
          plungerSpriteRef.current = null;
        }
        plungerAnimationStateRef.current = null;
      }, 100);

      return () => clearTimeout(timer);
    }
    return;
  }, [isPlungerMode, plungerWaterTexture, staticTextures.water]);

  // 4. NEW ITEM TRIGGER
  useEffect(() => {
    if (!triggerNewItem || !rendererRef.current) return;
    if (processedBetIds.current.has(triggerNewItem.id)) return;
    processedBetIds.current.add(triggerNewItem.id);

    const { texture, outcome, betAmount, maxRadius, isPoo, isPhone } =
      triggerNewItem;

    // Use custom size for POO or PHONE items
    const customSize = isPoo
      ? isMobile
        ? BONUS_MODE.POO_SIZE_MOBILE
        : BONUS_MODE.POO_SIZE
      : isPhone
        ? isMobile
          ? BONUS_MODE.PHONE_SIZE_MOBILE
          : BONUS_MODE.PHONE_SIZE
        : undefined;

    const newItem = new PixiFloater(
      outcome,
      betAmount,
      maxRadius,
      texture,
      isMobile,
      isMobile,
      customSize,
      isPoo,
      isPhone,
    );

    activeItemsRef.current.push(newItem);
    rendererRef.current.itemsContainer.addChild(newItem.sprite);

    if (processedBetIds.current.size > 50) {
      processedBetIds.current.clear();
    }
  }, [triggerNewItem, isMobile]);

  // 4B. PEE MODE SETUP
  useEffect(() => {
    if (
      !isPeeMode ||
      !isReady ||
      peeStreamTextures.length === 0 ||
      !rendererRef.current
    )
      return;

    // Reset PEE state for new stream
    peeHitCenterRef.current = false;
    peeResultRef.current = null;

    // Cleanup will happen in render loop when hit detected
  }, [isPeeMode, isReady, peeStreamTextures]);

  // 4C. PHONE MODE SETUP
  useEffect(() => {
    if (!isPhoneMode || !isReady || !rendererRef.current) return;

    // Reset PHONE state for new phone bonus
    phoneItemFinishedRef.current = false;
    phoneResultRef.current = null;
  }, [isPhoneMode, isReady]);

  // 4D. PLUNGER MODE SETUP
  useEffect(() => {
    if (!isPlungerMode || !isReady || !rendererRef.current) return;

    // Reset PLUNGER state for new plunger bonus
    plungerHitCenterRef.current = false;
    plungerResultRef.current = null;
    plungerSuckerSoundPlayedRef.current = false;

    // Initialize plunger animation state
    if (!plungerAnimationStateRef.current) {
      const maxRadius = rendererRef.current.maxRadius || 200;
      const plungerSize = isMobile
        ? BONUS_MODE.PLUNGER_SIZE_MOBILE
        : BONUS_MODE.PLUNGER_SIZE;
      plungerAnimationStateRef.current = {
        angle: Math.random() * Math.PI * 2,
        flowAngle: Math.random() * Math.PI * 2,
        swingSpeed: 0.02 + Math.random() * 0.01,
        swingAmplitude: maxRadius * (0.35 + Math.random() * 0.15),
        flowWobble: 0.03 + Math.random() * 0.015,
        directionBias: (Math.random() - 0.5) * 0.6,
        baseHeight: plungerSize * 2.2,
        animationStartTime: Date.now(),
        phase: 'approach',
        phaseSwitchTime: 0,
        isSuccess: false,
        currentSpinSpeed: 0.05, // Normal water spin speed
      };
    }
  }, [isPlungerMode, isReady, isMobile]);

  // 5. MAIN RENDER LOOP
  useEffect(() => {
    const app = pixiAppRef.current;
    const renderer = rendererRef.current;
    if (!app || !renderer || !isReady) return;

    const render = () => {
      if (!app.renderer) return; // Safety Check

      const centerX = app.screen.width / 2;
      const centerY = app.screen.height / 2;

      // === PEE STREAM ANIMATION ===
      if (
        isPeeMode &&
        !peeHitCenterRef.current &&
        peeStreamTextures.length > 0 &&
        renderer
      ) {
        // Initialize stream sprite on first frame
        if (!peeStreamRef.current) {
          const streamSize = isMobile
            ? BONUS_MODE.PEE_STREAM_SIZE_MOBILE
            : BONUS_MODE.PEE_STREAM_SIZE;
          const stream = new PIXI.Sprite(peeStreamTextures[0]);
          stream.anchor.set(0.5, 0.8);
          stream.width = streamSize;
          stream.height = streamSize * 2.2;

          peeStreamRef.current = stream;
          renderer.particlesContainer.addChild(stream);

          // Initialize animation state
          const maxRadius = renderer.maxRadius || 200;
          peeAnimationStateRef.current = {
            angle: Math.random() * Math.PI * 2,
            flowAngle: Math.random() * Math.PI * 2,
            swingSpeed: 0.02 + Math.random() * 0.01,
            swingAmplitude: maxRadius * (0.35 + Math.random() * 0.15),
            flowWobble: 0.03 + Math.random() * 0.015,
            directionBias: (Math.random() - 0.5) * 0.6,
            baseHeight: streamSize * 2.2,
            animationStartTime: Date.now(),
          };
        }

        // Animate stream
        if (peeStreamRef.current && peeAnimationStateRef.current) {
          const state = peeAnimationStateRef.current;
          const stream = peeStreamRef.current;
          const maxRadius = renderer.maxRadius || 200;
          const bottomEdge = centerY + maxRadius * 0.75;
          const winRadius = isMobile ? 70 : 100;
          const minAnimationDuration = 2000;

          state.angle += state.swingSpeed;
          state.flowAngle += state.flowWobble;

          const horizontalSwing =
            Math.sin(state.angle) * state.swingAmplitude +
            state.directionBias * state.swingAmplitude * 0.5;
          const wobbleX = Math.sin(state.flowAngle * 1.5) * 10;
          const heightVariationAmount =
            0.275 + Math.sin(state.angle * 0.7) * 0.125;
          const heightVariation =
            Math.sin(state.angle * 1.5) * heightVariationAmount;
          const dynamicHeight = state.baseHeight * (1 + heightVariation);

          const x = centerX + horizontalSwing + wobbleX;
          const y = bottomEdge;

          stream.x = x;
          stream.y = y;
          stream.height = dynamicHeight;
          stream.rotation =
            Math.sin(state.angle) * 0.18 + Math.sin(state.flowAngle) * 0.08;

          // Animate texture frames
          const frameIndex =
            Math.floor(Date.now() / BONUS_MODE.PEE_STREAM_FRAME_DURATION) % 3;
          stream.texture = peeStreamTextures[frameIndex];

          // Calculate top of stream position (accounting for rotation)
          const rotation = stream.rotation;
          const topOffsetFromAnchor = dynamicHeight * stream.anchor.y - 85;
          const topX = x + Math.sin(rotation) * topOffsetFromAnchor;
          const topY = y - Math.cos(rotation) * topOffsetFromAnchor;

          // Check if hit center
          const distanceFromCenter = Math.sqrt(
            Math.pow(topX - centerX, 2) + Math.pow(topY - centerY, 2),
          );

          const elapsedTime = Date.now() - state.animationStartTime;

          if (
            distanceFromCenter <= winRadius &&
            elapsedTime >= minAnimationDuration
          ) {
            // Hit center! Generate outcome within pee bonus range (varies by risk level)
            const peeRange = BONUS_ANIMATION_RANGES[currentRisk].pee;
            const outcome = generateVisualOutcome(currentRisk, peeRange);
            peeResultRef.current = { outcome, betAmount };
            peeHitCenterRef.current = true;

            // Notify parent
            if (onPeeFinished && peeResultRef.current) {
              onPeeFinished(
                peeResultRef.current.outcome,
                peeResultRef.current.betAmount,
              );
            }

            // Clean up stream
            if (peeStreamRef.current) {
              renderer.particlesContainer.removeChild(peeStreamRef.current);
              peeStreamRef.current.destroy();
              peeStreamRef.current = null;
            }
            peeAnimationStateRef.current = null;
          }
        }
      }

      // === PLUNGER ANIMATION ===
      if (
        isPlungerMode &&
        plungerTexture &&
        renderer &&
        plungerAnimationStateRef.current?.phase !== 'finished'
      ) {
        // Initialize plunger sprite on first frame
        if (!plungerSpriteRef.current) {
          const plungerSize = isMobile
            ? BONUS_MODE.PLUNGER_SIZE_MOBILE
            : BONUS_MODE.PLUNGER_SIZE;
          const plunger = new PIXI.Sprite(plungerTexture);
          plunger.anchor.set(0.5, 0.8); // Anchor at bottom like pee stream
          plunger.width = plungerSize;
          plunger.height = plungerSize * 2.2;

          plungerSpriteRef.current = plunger;
          renderer.particlesContainer.addChild(plunger);

          // Initialize animation state if not already done
          if (!plungerAnimationStateRef.current) {
            const maxRadius = renderer.maxRadius || 200;
            plungerAnimationStateRef.current = {
              angle: Math.random() * Math.PI * 2,
              flowAngle: Math.random() * Math.PI * 2,
              swingSpeed: 0.02 + Math.random() * 0.01,
              swingAmplitude: maxRadius * (0.35 + Math.random() * 0.15),
              flowWobble: 0.03 + Math.random() * 0.015,
              directionBias: (Math.random() - 0.5) * 0.6,
              baseHeight: plungerSize * 2.2,
              animationStartTime: Date.now(),
              phase: 'approach',
              phaseSwitchTime: 0,
              isSuccess: false,
              currentSpinSpeed: 0.05,
            };
          }
        }

        // Animate plunger
        if (plungerSpriteRef.current && plungerAnimationStateRef.current) {
          const plunger = plungerSpriteRef.current;
          const state = plungerAnimationStateRef.current;
          const maxRadius = renderer.maxRadius || 200;
          const bottomEdge = centerY + maxRadius * 0.75; // Same as pee stream
          const winRadius = isMobile ? 70 : 100;
          const minAnimationDuration = 2000;

          // Phase: APPROACH - Swing toward center, slow water spin
          if (state.phase === 'approach') {
            // Swing motion horizontally like pee stream (EXACT SAME LOGIC)
            state.angle += state.swingSpeed;
            state.flowAngle += state.flowWobble;

            const horizontalSwing =
              Math.sin(state.angle) * state.swingAmplitude +
              state.directionBias * state.swingAmplitude * 0.5;
            const wobbleX = Math.sin(state.flowAngle * 1.5) * 10;
            const heightVariationAmount =
              // 0.1375 + Math.sin(state.angle * 0.7) * 0.0625
              0.275 + Math.sin(state.angle * 0.7) * 0.125;
            const heightVariation =
              Math.sin(state.angle * 1.5) * heightVariationAmount;
            const dynamicHeight = state.baseHeight * (1 + heightVariation);

            const x = centerX + horizontalSwing + wobbleX;
            const y = bottomEdge;

            plunger.x = x;
            plunger.y = y;
            plunger.height = dynamicHeight;
            plunger.rotation =
              Math.sin(state.angle) * 0.18 + Math.sin(state.flowAngle) * 0.08;

            // Slow down water vortex spin
            state.currentSpinSpeed *= BONUS_MODE.PLUNGER_SPIN_SLOWDOWN_RATE;
            if (state.currentSpinSpeed < 0.001) state.currentSpinSpeed = 0;

            // Calculate top of plunger position (accounting for rotation)
            const rotation = plunger.rotation;
            const topOffsetFromAnchor = dynamicHeight * plunger.anchor.y - 85;
            const topX = x + Math.sin(rotation) * topOffsetFromAnchor;
            const topY = y - Math.cos(rotation) * topOffsetFromAnchor;

            // Check if top of plunger hit center
            const distanceFromCenter = Math.sqrt(
              Math.pow(topX - centerX, 2) + Math.pow(topY - centerY, 2),
            );

            const elapsedTime = Date.now() - state.animationStartTime;

            if (
              distanceFromCenter <= winRadius &&
              elapsedTime >= minAnimationDuration
            ) {
              // Hit center! Switch to PLUNGED phase
              state.phase = 'plunged';
              state.phaseSwitchTime = Date.now();
              state.isSuccess = true;

              // Change to success texture
              if (plungerSuccessTexture) {
                plunger.texture = plungerSuccessTexture;
              }

              // Play plunger sucker sound
              if (!plungerSuckerSoundPlayedRef.current) {
                plungerSuckerSound.play();
                plungerSuckerSoundPlayedRef.current = true;
              }

              // Generate outcome within plunger bonus range (only exists in medium/high risk)
              const bonusRanges = BONUS_ANIMATION_RANGES[
                currentRisk
              ] as (typeof BONUS_ANIMATION_RANGES)['medium'];
              const plungerRange = bonusRanges?.plunger || {
                min: 70,
                max: 100,
              };
              const outcome = generateVisualOutcome(currentRisk, plungerRange);
              plungerResultRef.current = { outcome, betAmount };
            }
          }

          // Phase: PLUNGED - Hold at center with success texture, then finish
          else if (state.phase === 'plunged') {
            // Hold position at center horizontally, but stay at bottom edge
            const maxRadius = renderer.maxRadius || 200;
            const bottomEdge = centerY + maxRadius * 0.75;

            plunger.x = centerX;
            plunger.y = bottomEdge; // Stay at bottom edge, don't move to centerY
            plunger.rotation = 0;

            // Resume water vortex spin slowly
            if (state.currentSpinSpeed < 0.05) {
              state.currentSpinSpeed += BONUS_MODE.PLUNGER_SPIN_RESUME_SPEED;
            }

            // Check if sucker duration elapsed
            if (
              Date.now() - state.phaseSwitchTime >=
              BONUS_MODE.PLUNGER_SUCKER_DURATION
            ) {
              // Switch to PULLOUT phase
              state.phase = 'pullout';
              state.phaseSwitchTime = Date.now();

              // Change back to normal PLUNGER texture
              if (plungerTexture) {
                plunger.texture = plungerTexture;
              }
            }
          }

          // Phase: PULLOUT - Pull plunger down off screen
          else if (state.phase === 'pullout') {
            const maxRadius = renderer.maxRadius || 200;
            const bottomEdge = centerY + maxRadius * 0.75;
            const pulloutProgress =
              (Date.now() - state.phaseSwitchTime) /
              BONUS_MODE.PLUNGER_PULLOUT_DURATION;

            // Keep X centered
            plunger.x = centerX;
            plunger.rotation = 0;

            // Animate Y moving down off screen
            const screenBottom = app.screen.height + plunger.height;
            const startY = bottomEdge;
            const endY = screenBottom;
            plunger.y = startY + (endY - startY) * Math.min(pulloutProgress, 1);

            // Check if pullout duration elapsed
            if (pulloutProgress >= 1) {
              // FINISHED - Notify parent and clean up
              plungerHitCenterRef.current = true;
              state.phase = 'finished';

              if (onPlungerFinished && plungerResultRef.current) {
                onPlungerFinished(
                  plungerResultRef.current.outcome,
                  plungerResultRef.current.betAmount,
                );
              }

              // Keep plunger off-screen visible until mode changes
            }
          }
        }
      }

      // Pass water spin speed when in plunger mode, otherwise normal speed
      const waterSpinSpeed =
        isPlungerMode && plungerAnimationStateRef.current
          ? plungerAnimationStateRef.current.currentSpinSpeed
          : undefined;
      renderer.drawBowl(centerX, centerY, waterSpinSpeed);

      // Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const particle = particlesRef.current[i];
        const alive = particle.update();
        if (!alive) {
          renderer.particlesContainer.removeChild(particle.sprite);
          particle.destroy();
          particlesRef.current.splice(i, 1);
        }
      }

      // Items
      for (let i = activeItemsRef.current.length - 1; i >= 0; i--) {
        const item = activeItemsRef.current[i];
        item.update(centerX, centerY);
        if (item.finished) {
          // Store POO result if this is a POO item
          if (item.isPoo) {
            pooResultRef.current = {
              outcome: item.outcome,
              betAmount: item.betAmount,
            };
          }

          // Store PHONE result if this is a PHONE item
          if (item.isPhone) {
            phoneResultRef.current = {
              outcome: item.outcome,
              betAmount: item.betAmount,
            };
            phoneItemFinishedRef.current = true;

            // Notify parent about phone bonus win
            if (onPhoneFinished && phoneResultRef.current) {
              onPhoneFinished(
                phoneResultRef.current.outcome,
                phoneResultRef.current.betAmount,
              );
            }
          }

          // Play hit sound when item reaches center (skip for POO and PHONE items as they have their own music)
          if (!item.isPoo && !item.isPhone) {
            hitSound.play();
          }

          if (renderer.particleTexture) {
            const color = parseInt(COLORS.medium.replace('#', ''), 16);
            for (let j = 0; j < 15; j++) {
              const particle = new PixiParticle(
                centerX,
                centerY,
                color,
                renderer.particleTexture,
              );
              particlesRef.current.push(particle);
              renderer.particlesContainer.addChild(particle.sprite);
            }
          }
          renderer.itemsContainer.removeChild(item.sprite);
          item.destroy();
          activeItemsRef.current.splice(i, 1);
          if (onItemFinished) {
            onItemFinished(
              item.outcome,
              item.betAmount,
              item.isPoo,
              item.isPhone,
            );
          }
        }
      }

      // Sound
      if (activeItemsRef.current.length > 0) {
        flushSound.playLoop();
      } else {
        flushSound.pauseLoop();
      }

      // Multiplier animation - use backend multiplier if available, otherwise generate visual multiplier
      const now = Date.now();
      if (
        now - lastMultiplierUpdateRef.current >
        ANIMATION.MULTIPLIER_UPDATE_INTERVAL
      ) {
        // If backend provides a multiplier, use it directly (for final result display)
        if (backendMultiplier !== null && backendMultiplier !== undefined) {
          displayMultiplierRef.current = backendMultiplier;
        } else {
          // Generate visual multiplier for animation
          // Use custom range for pee bonus mode to show multipliers within the pee range during animation
          const customRange =
            isPeeMode && !peeHitCenterRef.current
              ? BONUS_ANIMATION_RANGES[currentRisk].pee
              : undefined;

          displayMultiplierRef.current = generateVisualOutcome(
            currentRisk,
            customRange,
          );
        }
        lastMultiplierUpdateRef.current = now;
      }

      // Show WINNER display after special bonus items finish flushing
      // - POO: after POO item finishes flushing
      // - PEE: after stream reaches center
      // - PHONE: after phone item finishes flushing
      // - PLUNGER: after plunger reaches center
      const showWinnerDisplay =
        (isPooMode &&
          activeItemsRef.current.length === 0 &&
          pooResultRef.current !== null) ||
        (isPeeMode &&
          peeHitCenterRef.current &&
          peeResultRef.current !== null) ||
        (isPhoneMode &&
          phoneItemFinishedRef.current &&
          phoneResultRef.current !== null) ||
        (isPlungerMode &&
          plungerHitCenterRef.current &&
          plungerResultRef.current !== null);

      const resultToShow = isPeeMode
        ? peeResultRef.current
        : isPhoneMode
          ? phoneResultRef.current
          : isPlungerMode
            ? plungerResultRef.current
            : pooResultRef.current;

      renderer.drawMultiplier(
        centerX,
        centerY,
        displayMultiplierRef.current,
        activeItemsRef.current.length,
        lastWinMultiplier,
        hasPlacedFirstBet,
        isMobile,
        showWinnerDisplay,
        resultToShow,
      );
    };

    app.ticker.add(render);
    return () => {
      app.ticker.remove(render);
    };
  }, [
    currentRisk,
    lastWinMultiplier,
    hasPlacedFirstBet,
    isMobile,
    isReady,
    onItemFinished,
    isPooMode,
    isPeeMode,
    isPhoneMode,
    isPlungerMode,
    hitSound,
    flushSound,
    betAmount,
    onPeeFinished,
    onPhoneFinished,
    onPlungerFinished,
    peeStreamTextures,
    plungerTexture,
    plungerSuccessTexture,
    plungerSuckerSound,
    backendMultiplier,
  ]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative overflow-hidden flex justify-center items-center bg-gradient-radial from-[#111111] to-[#000000]"
    />
  );
}
