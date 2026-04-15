'use client';

import { useEffect, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { useSetPixiRenderer } from '@/context/PixiRendererContext';
import { getDoorMultipliers } from '@/lib/constants';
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

  /** Init Pixi */
  useEffect(() => {
    console.log(
      '[LadyboyCanvas] Init effect running, containerRef:',
      !!containerRef.current,
    );
    if (!containerRef.current) return;

    const container = containerRef.current;
    let destroyed = false;

    const init = async () => {
      console.log('[LadyboyCanvas] Starting Pixi initialization');
      const app = new Application();

      await app.init({
        background: '#0b0b0b',
        resizeTo: container,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });
      console.log('[LadyboyCanvas] Pixi app initialized');

      if (destroyed) {
        console.log('[LadyboyCanvas] Component destroyed, cleaning up');
        app.destroy(true);
        return;
      }

      appRef.current = app;
      container.appendChild(app.canvas);
      console.log('[LadyboyCanvas] Canvas appended to container');

      rendererRef.current = new LadyboyGameRenderer(app);
      console.log('[LadyboyCanvas] LadyboyGameRenderer created');

      setPixiRenderer(rendererRef.current);
      console.log('[LadyboyCanvas] Renderer set in context');

      // Initialize renderer with game assets
      rendererRef.current.initialize(assets);
      console.log('[LadyboyCanvas] Renderer initialized with assets');

      rendererRef.current.resize(isMobile());
      console.log('[LadyboyCanvas] Renderer resized');

      // Initialize door data in store with current risk
      const risk = useLadyboyStore.getState().currentRisk;
      initializeDoors(getDoorMultipliers(risk));
      console.log('[LadyboyCanvas] Doors initialized in store');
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
  }, [assets, setPixiRenderer, initializeDoors]);

  /** Update doors when risk level changes */
  useEffect(() => {
    const multipliers = getDoorMultipliers(currentRisk);
    initializeDoors(multipliers);
    rendererRef.current?.updateDoorMultipliers(currentRisk);
  }, [currentRisk, initializeDoors]);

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
