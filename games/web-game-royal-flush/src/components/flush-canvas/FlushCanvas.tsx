'use client';

import { useEffect, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { useSetPixiRenderer } from '@/context/PixiRendererContext';
import { PixiGameRenderer } from '@/lib/pixiRenderUtils';
import { Application } from 'pixi.js';

import styles from './FlushCanvas.module.css';
import { useFlushBonusWaterTextures } from './useBonusWaterTexture';

/** Checks if the device is mobile based on screen width */
function isMobile(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

export function FlushCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const rendererRef = useRef<PixiGameRenderer | null>(null);

  const setPixiRenderer = useSetPixiRenderer();

  const assets = useAssets();

  useFlushBonusWaterTextures();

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

      rendererRef.current = new PixiGameRenderer(app);
      setPixiRenderer(rendererRef.current);

      rendererRef.current.loadBackgroundImage(assets.background);
      rendererRef.current.loadToiletSeat(assets.toiletSeat);
      rendererRef.current.loadWaterImage(assets.water);

      const ticker = () => {
        const centerX = app.screen.width / 2;
        const centerY = app.screen.height / 2;

        rendererRef.current?.drawBowl(
          centerX,
          centerY,
          rendererRef.current.spinSpeedOverride,
        );
      };

      rendererRef.current?.resize(isMobile());

      app.ticker.add(ticker);
    };

    init();

    return () => {
      destroyed = true;
      if (appRef.current) {
        appRef.current.destroy(true);
      }
      appRef.current = null;
      rendererRef.current = null;
    };
  }, []);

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
