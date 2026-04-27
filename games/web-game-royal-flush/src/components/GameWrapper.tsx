'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { AssetProvider } from '@/context/AssetContext';
import { GameAssets, loadGameAssets } from '@/lib/assetLoader';
import { ASSETS, RISK_LEVELS, RiskLevel } from '@/lib/constants';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import { AuthenticateResponse, GameEventType } from '@wtfstudios/game-client';
import {
  GameFooter,
  GameHeader,
  GameProvider,
  IntroVideo,
  LoadingScreen,
} from '@wtfstudios/game-ui';
import type { InfoCardData } from '@wtfstudios/game-ui';

import { FlushGame } from './FlushGame';
import { FlushRoundManager } from './FlushRoundManager';
import styles from './GameWrapper.module.css';
import { GameControls } from './game-controls';

const LOADING_STORAGE_KEY = 'wtf-royal-flush-dont-show-info';

const LOADING_INFO_CARDS: InfoCardData[] = [
  {
    image: ASSETS.FLUSH_ITEMS_AND_HIT_MULTIPLIERS_IMG,
    title: 'Flush items and hit multipliers',
  },
  {
    image: ASSETS.BIGGER_MULTIPLIERS_IMG,
    title: 'Increase risk = bigger multipliers',
  },
  {
    image: ASSETS.CRAZIER_BONUSES_IMG,
    title: 'Increase risk = crazier bonuses',
  },
];

interface GameWrapperProps {
  url: string;
}

const ErrorScreen = ({ message }: { message: string }) => (
  <div className={styles.errorContainer}>
    <p className={styles.errorText}>Application Error: {message}</p>
  </div>
);

export function GameWrapper({ url }: Readonly<GameWrapperProps>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [assets, setAssets] = useState<GameAssets | null>(null);
  const [assetProgress, setAssetProgress] = useState(0);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);

  // IFRAME ZOOM: Proportional scale-down for small screens / small iframes
  const updateGameScale = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const windowWidth = window.visualViewport?.width ?? window.innerWidth;
    const windowHeight = window.visualViewport?.height ?? window.innerHeight;
    const BASE_WIDTH = 400;
    const BASE_HEIGHT = 700;
    const widthRatio = windowWidth / BASE_WIDTH;
    const heightRatio = windowHeight / BASE_HEIGHT;
    const rawZoom = Math.min(widthRatio, heightRatio);
    const zoomLevel = parseFloat(
      Math.min(1, Math.max(0.35, rawZoom)).toFixed(2),
    );

    const inverseZoom = 1 / zoomLevel;

    if (zoomLevel < 1) {
      container.style.width = `${Math.round(windowWidth * inverseZoom)}px`;
      container.style.height = `${Math.round(windowHeight * inverseZoom)}px`;
      container.style.transform = `scale(${zoomLevel})`;
      container.style.transformOrigin = '0 0';
    } else {
      container.style.width = '';
      container.style.height = '';
      container.style.transform = 'none';
      container.style.transformOrigin = 'center center';
    }
  }, []);

  useEffect(() => {
    requestAnimationFrame(() => {
      updateGameScale();
    });

    const handleResize = () => updateGameScale();

    window.addEventListener('resize', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, [updateGameScale]);

  useEffect(() => {
    if (assets) {
      requestAnimationFrame(() => {
        updateGameScale();
      });
    }
  }, [assets, showIntro, updateGameScale]);

  const handleError = useCallback((error: Error) => {
    console.error('[GameProvider] Application Error:', error.message);
  }, []);

  const loadAssets = useCallback(async () => {
    setAssetError(null);
    setAssetProgress(0);

    try {
      const loadedAssets = await loadGameAssets((progress) => {
        setAssetProgress(progress.progress);
      });
      setAssets(loadedAssets);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load assets';
      console.error('[AssetLoader] Failed to load assets:', error);
      setAssetError(message);
    }
  }, []);

  const setMultiplierTables = useFlushStore((s) => s.setMultiplierTables);

  const handleAuthenticated = useCallback(
    (response: AuthenticateResponse) => {
      const flushEvent = response.event_types?.[GameEventType.FLUSH_EVENT];
      if (flushEvent) {
        const tables: Partial<Record<RiskLevel, number[]>> = {};

        for (const risk of RISK_LEVELS) {
          const key = Object.keys(flushEvent).find(
            (k) => k.toLowerCase() === risk,
          );
          if (key && flushEvent[key]?.length > 0) {
            tables[risk] = flushEvent[key];
          } else {
            console.warn(
              `[GameWrapper] Missing multiplier data for risk level: ${risk}`,
            );
          }
        }

        setMultiplierTables(tables);
      }
      loadAssets();
    },
    [loadAssets, setMultiplierTables],
  );

  const handleIntroEnd = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleStartClick = useCallback(() => {
    setGameStarted(true);
  }, []);

  const renderErrorScreen = useCallback(
    (error: Error) => <ErrorScreen message={error.message} />,
    [],
  );

  return (
    <GameProvider
      url={url}
      onError={handleError}
      onAuthenticated={handleAuthenticated}
      renderLoader={() => (
        <LoadingScreen
          progress={0}
          storageKey={LOADING_STORAGE_KEY}
          infoCards={LOADING_INFO_CARDS}
          logoSrc={ASSETS.LOGO}
          logoAlt="Royal Flush"
          backgroundSrc={ASSETS.LOADING_BG}
          footerLogoSrc={ASSETS.WTFSTUDIOS_IMG}
          footerLogoAlt="WTF Studios"
        />
      )}
      renderError={renderErrorScreen}
    >
      {assets && gameStarted ? (
        <AssetProvider assets={assets}>
          <FlushRoundManager />
          {showIntro && (
            <IntroVideo
              gameName="Royal Flush"
              logoSrc={ASSETS.LOGO}
              introVideo={assets.introVideo}
              backgroundMusic={assets.sounds.backgroundMusic}
              onVideoEnd={handleIntroEnd}
            />
          )}
          <div ref={containerRef} className={styles.layout}>
            {!showIntro && (
              <>
                <GameHeader gameName="Royal Flush" logoSrc={ASSETS.LOGO} />
                <GameFooter>
                  <GameControls />
                </GameFooter>
              </>
            )}
            <FlushGame />
          </div>
        </AssetProvider>
      ) : (
        <div ref={containerRef}>
          <LoadingScreen
            progress={assetProgress}
            error={assetError}
            onRetryClick={loadAssets}
            onStartClick={handleStartClick}
            storageKey={LOADING_STORAGE_KEY}
            infoCards={LOADING_INFO_CARDS}
            logoSrc={ASSETS.LOGO}
            logoAlt="Royal Flush"
            backgroundSrc={ASSETS.LOADING_BG}
            footerLogoSrc={ASSETS.WTFSTUDIOS_IMG}
            footerLogoAlt="WTF Studios"
          />
        </div>
      )}
    </GameProvider>
  );
}
