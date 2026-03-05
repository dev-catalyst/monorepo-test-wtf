'use client';

import { useCallback, useEffect, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { ANIMATION, GAME_SETTINGS } from '@/lib/constants';
import { PixiGameRenderer } from '@/lib/pixiRenderUtils';
import { PixiFloater } from '@/lib/pixiTypes';
import { FlushRound } from '@/store/useRoyalFlushStore';
import { Application, Container, Graphics, Sprite } from 'pixi.js';

import styles from './FlushCanvas.module.css';

/** Checks if the device is mobile based on screen width */
function isMobile(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

interface FlushCanvasProps {
  activeRounds: FlushRound[];
  completeRound: (roundId: string) => void;
}

export function FlushCanvas({
  activeRounds = [],
  completeRound,
}: FlushCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const vortexRef = useRef<Sprite | null>(null);
  const objectLayerRef = useRef<Container | null>(null);
  const rendererRef = useRef<PixiGameRenderer | null>(null);

  const processedBetIds = useRef<Set<string>>(new Set());
  const activeItemsRef = useRef<PixiFloater[]>([]);

  const displayMultiplierRef = useRef(1);
  const lastMultiplierRef = useRef(1);

  const winnerTimerRef = useRef(0);
  const showWinnerRef = useRef(false);

  const assets = useAssets();

  const hasPlacedFirstBet = true;

  /** Bowl radius */
  const getBowlRadius = useCallback((width: number, height: number): number => {
    const multiplier = isMobile()
      ? GAME_SETTINGS.BOWL_RADIUS_MULTIPLIER_MOBILE
      : GAME_SETTINGS.BOWL_RADIUS_MULTIPLIER;

    return Math.min(width, height) * multiplier;
  }, []);

  /** Setup sprites */
  const setupSprites = useCallback(
    (app: Application): Container => {
      const { width, height } = app.screen;
      const centerX = width / 2;
      const centerY = height / 2;
      const bowlRadius = getBowlRadius(width, height);

      const gameContainer = new Container();

      const background = new Sprite(assets.background);
      background.anchor.set(0.5);
      background.position.set(centerX, centerY);
      background.scale.set(
        Math.max(
          width / background.texture.width,
          height / background.texture.height,
        ),
      );
      gameContainer.addChild(background);

      const vortex = new Sprite(assets.water);
      vortex.anchor.set(0.5);
      vortex.position.set(centerX, centerY);
      vortex.scale.set((bowlRadius * 2) / vortex.texture.width);

      const mask = new Graphics();
      mask.circle(centerX, centerY, bowlRadius);
      mask.fill(0xffffff);
      vortex.mask = mask;

      vortexRef.current = vortex;

      gameContainer.addChild(mask);
      gameContainer.addChild(vortex);

      const objectLayer = new Container();
      objectLayerRef.current = objectLayer;
      gameContainer.addChild(objectLayer);

      const toiletSeat = new Sprite(assets.toiletSeat);
      toiletSeat.anchor.set(0.5);
      toiletSeat.position.set(centerX, centerY);

      const toiletHeight = height * GAME_SETTINGS.TOILET_HEIGHT_SCALE;
      toiletSeat.height = toiletHeight;
      toiletSeat.width =
        toiletHeight * (toiletSeat.texture.width / toiletSeat.texture.height);

      gameContainer.addChild(toiletSeat);

      return gameContainer;
    },
    [assets, getBowlRadius],
  );

  /** Init Pixi */
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    let destroyed = false;

    const init = async () => {
      const app = new Application();

      await app.init({
        background: '#0b0b0b',
        resizeTo: container,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });

      if (destroyed) {
        app.destroy(true);
        return;
      }

      appRef.current = app;
      container.appendChild(app.canvas);

      const gameContainer = setupSprites(app);
      app.stage.addChild(gameContainer);

      rendererRef.current = new PixiGameRenderer(app);

      const ticker = () => {
        if (vortexRef.current) {
          vortexRef.current.rotation -= ANIMATION.VORTEX_ROTATION_SPEED;
        }

        const centerX = app.screen.width / 2;
        const centerY = app.screen.height / 2;

        for (let i = activeItemsRef.current.length - 1; i >= 0; i--) {
          const floater = activeItemsRef.current[i];

          floater.update(centerX, centerY);

          if (floater.finished) {
            lastMultiplierRef.current = floater.outcome;

            showWinnerRef.current = true;
            winnerTimerRef.current = 2000;

            completeRound((floater as any).id);

            objectLayerRef.current?.removeChild(floater.sprite);
            floater.destroy();

            activeItemsRef.current.splice(i, 1);
          }
        }

        const hasActiveItems = activeItemsRef.current.length > 0;

        /** Winner display timer */
        if (showWinnerRef.current) {
          winnerTimerRef.current -= app.ticker.deltaMS;

          rendererRef.current?.drawMultiplier(
            centerX,
            centerY,
            lastMultiplierRef.current,
            0,
            lastMultiplierRef.current,
            hasPlacedFirstBet,
            isMobile(),
            true,
            null,
          );

          if (winnerTimerRef.current <= 0) {
            showWinnerRef.current = false;
          }

          return;
        }

        /** Rolling multiplier only when active items exist */
        if (hasActiveItems) {
          displayMultiplierRef.current += app.ticker.deltaMS * 0.002;

          if (displayMultiplierRef.current > 9.99) {
            displayMultiplierRef.current = 1;
          }
          rendererRef.current?.drawMultiplier(
            centerX,
            centerY,
            displayMultiplierRef.current,
            activeItemsRef.current.length,
            lastMultiplierRef.current,
            hasPlacedFirstBet,
            isMobile(),
            false,
            null,
          );

          return;
        }

        /** Nothing active → draw nothing */
      };

      app.ticker.add(ticker);
    };

    init();

    return () => {
      destroyed = true;
      if (appRef.current) {
        appRef.current.destroy(true);
      }
      appRef.current = null;
      vortexRef.current = null;
      objectLayerRef.current = null;
      rendererRef.current = null;
    };
  }, [setupSprites]);

  /** Handle activeRounds */
  useEffect(() => {
    if (!rendererRef.current || !appRef.current) return;

    activeRounds.forEach((round) => {
      if (processedBetIds.current.has(round.roundId)) return;
      if (!rendererRef.current || !appRef.current) return;

      processedBetIds.current.add(round.roundId);

      const { width, height } = appRef.current.screen;

      const floater = new PixiFloater(
        round.multiplier,
        round.betAmount,
        getBowlRadius(width, height) / 2,
        round.texture,
      );

      (floater as any).id = round.roundId;

      activeItemsRef.current.push(floater);
      objectLayerRef.current?.addChild(floater.sprite);
    });

    if (processedBetIds.current.size > 200) {
      processedBetIds.current.clear();
    }
  }, [activeRounds, getBowlRadius]);

  /** Handle window resize */
  useEffect(() => {
    let resizeTimer: ReturnType<typeof setTimeout>;

    const handleResize = () => {
      clearTimeout(resizeTimer);

      resizeTimer = setTimeout(() => {
        const app = appRef.current;
        const container = containerRef.current;

        if (!app || !app.renderer || !container) return;

        try {
          app.renderer.resize(container.clientWidth, container.clientHeight);

          app.stage.removeChildren().forEach((child) => child.destroy());

          const gameContainer = setupSprites(app);
          app.stage.addChild(gameContainer);
        } catch (error) {
          console.warn('Resize skipped due to error:', error);
        }
      }, 50);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [setupSprites]);

  return <div ref={containerRef} className={styles.canvas} />;
}
