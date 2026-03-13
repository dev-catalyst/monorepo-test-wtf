'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import Image from 'next/image';

import { useMobileDetect } from '@/hooks/useMobileDetect';
import { ASSETS } from '@/lib/constants';

import styles from './LoadingScreen.module.css';

const STORAGE_KEY = 'wtf-royal-flush-dont-show-info';

const safeLocalStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Silently fail in iframe contexts where localStorage might be blocked
    }
  },
};

const getInitialShowInfoSection = (): boolean => {
  if (typeof window === 'undefined') return true;
  return safeLocalStorage.getItem(STORAGE_KEY) !== 'true';
};

const INFO_CARDS = [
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

function InfoCard({ image, title }: { image: string; title: string }) {
  return (
    <div className={styles.infoCard}>
      <div className={styles.cardImage}>
        <Image src={image} alt={title} width={161} height={144} />
      </div>

      <p className={styles.cardTitle}>{title}</p>
    </div>
  );
}

function RadioButton({
  checked,
  onClick,
}: {
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className={styles.radioButton}>
      {checked && <div className={styles.radioInner} />}
    </button>
  );
}

interface LoadingScreenProps {
  progress: number;
  onStartClick?: () => void;
  error?: string | null;
  onRetryClick?: () => void;
}

export const LoadingScreen = ({
  progress,
  onStartClick,
  error,
  onRetryClick,
}: LoadingScreenProps) => {
  const isLoaded = progress >= 100;
  const { isMobile } = useMobileDetect();

  const [dontShowAgain, setDontShowAgain] = useState(true);
  const [showInfoSection] = useState(getInitialShowInfoSection);

  const [currentSlide, setCurrentSlide] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const sliderRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef(0);

  const [viewportWidth, setViewportWidth] = useState(0);

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleDontShowToggle = useCallback(() => {
    const newValue = !dontShowAgain;
    setDontShowAgain(newValue);
    safeLocalStorage.setItem(STORAGE_KEY, String(newValue));
  }, [dontShowAgain]);

  const cardWidth = 195;
  const gap = 16;
  const leftPadding = 32;

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const currentX = e.touches[0].clientX;
    setDragOffset(touchStartX.current - currentX);
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;

    setIsDragging(false);

    const threshold = 40;

    if (dragOffset > threshold && currentSlide < INFO_CARDS.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else if (dragOffset < -threshold && currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }

    setDragOffset(0);
  };

  const getTransformValue = () => {
    const effectiveWidth =
      viewportWidth ||
      (typeof window !== 'undefined' ? window.innerWidth : 375);

    const totalContentWidth =
      INFO_CARDS.length * cardWidth + (INFO_CARDS.length - 1) * gap;

    const maxScroll = Math.max(
      0,
      totalContentWidth - effectiveWidth + leftPadding * 2,
    );

    let baseTranslate = currentSlide * (cardWidth + gap);

    if (isDragging) baseTranslate += dragOffset;

    return Math.max(0, Math.min(baseTranslate, maxScroll));
  };

  const handleStartClick = () => {
    if (dontShowAgain) safeLocalStorage.setItem(STORAGE_KEY, 'true');
    onStartClick?.();
  };

  return (
    <div className={styles.wrapper}>
      <Image
        src={ASSETS.LOADING_BG}
        alt="Royal Flush"
        fill
        priority
        className={styles.background}
      />

      <div className={styles.container}>
        <Image
          src={ASSETS.LOGO}
          alt="Royal Flush"
          width={260}
          height={120}
          className={styles.logo}
        />

        <div className={styles.loadingArea}>
          {!isLoaded ? (
            <div className={styles.progressContainer}>
              <div className={styles.loadingText}>Loading</div>

              <div className={styles.progressTrack}>
                <div
                  className={styles.progressBar}
                  style={{
                    width: `${Math.min(100, Math.max(0, progress))}%`,
                  }}
                />
              </div>
            </div>
          ) : error ? (
            <div className={styles.errorContainer}>
              <span className={styles.errorText}>{error}</span>
              {onRetryClick && (
                <button className={styles.retryButton} onClick={onRetryClick}>
                  Retry
                </button>
              )}
            </div>
          ) : (
            <div className={styles.loadedContent}>
              {showInfoSection && (
                <div className={styles.infoSection}>
                  {!isMobile ? (
                    <div className={styles.cardsRow}>
                      {INFO_CARDS.map((card, index) => (
                        <InfoCard key={index} {...card} />
                      ))}
                    </div>
                  ) : (
                    <div
                      className={styles.mobileSlider}
                      onTouchStart={handleTouchStart}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                    >
                      <div
                        ref={sliderRef}
                        className={`${styles.sliderTrack} ${
                          !isDragging ? styles.sliderAnimate : ''
                        }`}
                        style={{
                          paddingLeft: `${leftPadding}px`,
                          transform: `translateX(-${getTransformValue()}px)`,
                        }}
                      >
                        {INFO_CARDS.map((card, index) => (
                          <InfoCard key={index} {...card} />
                        ))}
                      </div>
                    </div>
                  )}

                  <div className={styles.dontShowRow}>
                    <RadioButton
                      checked={dontShowAgain}
                      onClick={handleDontShowToggle}
                    />

                    <span
                      className={styles.dontShowText}
                      onClick={handleDontShowToggle}
                    >
                      Don&apos;t show again
                    </span>
                  </div>
                </div>
              )}

              <button className={styles.startButton} onClick={handleStartClick}>
                Start Game
              </button>
            </div>
          )}
        </div>
      </div>

      {!isLoaded && (
        <div className={styles.footer}>
          <Image
            src={ASSETS.WTFSTUDIOS_IMG}
            alt="WTF Studios"
            width={150}
            height={40}
          />
        </div>
      )}
    </div>
  );
};
