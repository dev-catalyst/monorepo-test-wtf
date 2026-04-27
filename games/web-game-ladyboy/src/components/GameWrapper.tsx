'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { AssetProvider } from '@/context/AssetContext';
import { GameAssets, loadGameAssets } from '@/lib/assetLoader';
import { ASSETS } from '@/lib/constants';

import {
  GameHeader,
  GameProvider,
  IntroVideo,
  LoadingScreen,
} from '@wtfstudios/game-ui';
import type { InfoCardData } from '@wtfstudios/game-ui';

import styles from './GameWrapper.module.css';
import { LadyboyGame } from './LadyboyGame';
import { LadyboyRoundManager } from './LadyboyRoundManager';

const LOADING_STORAGE_KEY = 'wtf-ladyboy-dont-show-info';

const LOADING_INFO_CARDS: InfoCardData[] = [
  {
    image: ASSETS.GAME_INFO_1,
    title: 'Find a hooker behind a door to win',
  },
  {
    image: ASSETS.GAME_INFO_2,
    title: 'Find the ladyboy and you lose',
  },
  {
    image: ASSETS.GAME_INFO_3,
    title: 'Increase difficulty for bigger wins',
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
      const loadedAssets = await loadGameAssets(
        (progress: { progress: number }) => {
          setAssetProgress(progress.progress);
        },
      );
      setAssets(loadedAssets);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load assets';
      console.error('[AssetLoader] Failed to load assets:', error);
      setAssetError(message);
    }
  }, []);

  const handleAuthenticated = useCallback(() => {
    loadAssets();
  }, [loadAssets]);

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
          logoAlt="Ladyboy Game"
          backgroundSrc={ASSETS.LOADING_BG}
          footerLogoSrc={ASSETS.WTFSTUDIOS_IMG}
          footerLogoAlt="WTF Studios"
        />
      )}
      renderError={renderErrorScreen}
    >
      {assets && gameStarted ? (
        <AssetProvider assets={assets}>
          <LadyboyRoundManager />
          {showIntro && (
            <IntroVideo
              gameName="Ladyboy"
              logoSrc={ASSETS.LOGO}
              introVideo={assets.introVideo}
              backgroundMusic={assets.sounds.backgroundMusic}
              onVideoEnd={handleIntroEnd}
            />
          )}
          <div ref={containerRef} className={styles.layout}>
            {!showIntro && (
              <GameHeader gameName="Ladyboy" logoSrc={ASSETS.LOGO} />
            )}
            <LadyboyGame showFooter={!showIntro} />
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
            logoAlt="Ladyboy Game"
            backgroundSrc={ASSETS.LOADING_BG}
            footerLogoSrc={ASSETS.WTFSTUDIOS_IMG}
            footerLogoAlt="WTF Studios"
          />
        </div>
      )}
    </GameProvider>
  );
}
