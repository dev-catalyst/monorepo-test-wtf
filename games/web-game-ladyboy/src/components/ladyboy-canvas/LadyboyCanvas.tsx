'use client';

import { useEffect, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { useSetPixiRenderer } from '@/context/PixiRendererContext';
import { LadyboyGameRenderer } from '@/lib/pixiRenderUtils';
import { useLadyboyStore } from '@/store/useLadyboyStore';
import { Application } from 'pixi.js';

import styles from './LadyboyCanvas.module.css';

/** Checks if the device is mobile based on screen width */
function isMobile(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

/**
 * Ladyboy Canvas Component
 *
 * Renders the door selection game with PixiJS
 */
export function LadyboyCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const rendererRef = useRef<LadyboyGameRenderer | null>(null);

  const setPixiRenderer = useSetPixiRenderer();
  const assets = useAssets();
  const initializeDoors = useLadyboyStore((state) => state.initializeDoors);
  const currentRisk = useLadyboyStore((state) => state.currentRisk);
  // Subscribe to the multiplier list for the current risk so the canvas
  // re-runs init effects if the auth-supplied table arrives or changes.
  const currentMultipliers = useLadyboyStore(
    (state) => state.multiplierTables[state.currentRisk] ?? [],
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

      rendererRef.current = new LadyboyGameRenderer(app);

      setPixiRenderer(rendererRef.current);

      rendererRef.current.initialize(assets, currentMultipliers);

      rendererRef.current.resize(isMobile());

      initializeDoors(currentMultipliers);
    };

    init().catch((error) => {
      console.error('[LadyboyCanvas] Initialization error:', error);
    });

    return () => {
      destroyed = true;
      if (appRef.current) {
        appRef.current.destroy(true);
      }
      appRef.current = null;
      rendererRef.current = null;
    };
    // currentMultipliers intentionally excluded from deps — init runs once
    // per mount; the separate effect below handles multiplier/risk changes.
  }, [assets, setPixiRenderer, initializeDoors]);

  /** Update doors when risk level or backing multipliers change */
  useEffect(() => {
    initializeDoors(currentMultipliers);
    rendererRef.current?.updateDoorMultipliers(currentMultipliers);
  }, [currentRisk, currentMultipliers, initializeDoors]);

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
          rendererRef.current?.resize(isMobile());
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
  }, []);

  return <div ref={containerRef} className={styles.canvas} />;
}
