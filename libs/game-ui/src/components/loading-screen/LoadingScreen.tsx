'use client';

import {
  CSSProperties,
  TouchEvent as ReactTouchEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { useMobileDetect } from '../../hooks/useMobileDetect.js';

/* ============================
   Types
============================ */

export interface InfoCardData {
  image: string;
  title: string;
}

export interface LoadingScreenProps {
  progress: number;
  onStartClick?: () => void;
  error?: string | null;
  onRetryClick?: () => void;
  storageKey: string;
  infoCards: InfoCardData[];
  logoSrc: string;
  logoAlt: string;
  backgroundSrc: string;
  footerLogoSrc?: string;
  footerLogoAlt?: string;
}

/* ============================
   localStorage helper
============================ */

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

/* ============================
   Keyframes
============================ */

const KEYFRAMES = `
@keyframes gameUiLoadFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}`;

/* ============================
   Styles
============================ */

const wrapperStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 200,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'hidden',
  height: '100%',
  userSelect: 'none',
  animation: 'gameUiLoadFadeIn 0.3s ease-out',
};

const backgroundStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  zIndex: 0,
};

const containerStyle: CSSProperties = {
  position: 'relative',
  zIndex: 10,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 24,
};

const logoImageStyle: CSSProperties = {
  width: 260,
  objectFit: 'contain',
  filter: 'drop-shadow(0 10px 20px rgba(0, 0, 0, 0.6))',
};

const loadingAreaStyle: CSSProperties = {
  minHeight: 60,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
};

const progressContainerStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 12,
};

const loadingTextStyle: CSSProperties = {
  fontSize: 10,
  letterSpacing: 4,
  textTransform: 'uppercase',
  color: 'rgba(255, 255, 255, 0.4)',
  fontWeight: 500,
  textShadow: '0.514px 0.411px 0.411px rgba(0, 0, 0, 0.25)',
};

const progressTrackStyle: CSSProperties = {
  width: 166,
  height: 17,
  background: 'black',
  borderRadius: 35,
  padding: 5,
  display: 'flex',
  alignItems: 'center',
};

const progressBarBase: CSSProperties = {
  height: 7,
  background: '#a5a5a5',
  borderRadius: 35,
  transition: 'width 0.3s ease-out',
};

const loadedContentStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 32,
  animation: 'gameUiLoadFadeIn 0.3s ease-out',
  width: '100%',
};

const cardsRowStyle: CSSProperties = {
  display: 'flex',
  gap: 24,
  justifyContent: 'center',
};

const infoCardStyle: CSSProperties = {
  width: 195,
  padding: 12,
  borderRadius: 8,
  border: '1px solid white',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  background: 'rgba(0, 0, 0, 0.4)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 15,
  flexShrink: 0,
  userSelect: 'none',
};

const cardImageContainerStyle: CSSProperties = {
  width: '100%',
  height: 144,
  borderRadius: 8,
  overflow: 'hidden',
  pointerEvents: 'none',
};

const cardImageStyle: CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
};

const cardTitleStyle: CSSProperties = {
  color: 'white',
  fontSize: 16,
  textAlign: 'center',
  fontWeight: 600,
  lineHeight: 1,
};

const mobileSliderStyle: CSSProperties = {
  width: '100vw',
  marginLeft: 'calc(50% - 50vw)',
};

const sliderTrackBase: CSSProperties = {
  display: 'flex',
  gap: 24,
  willChange: 'transform',
};

const dontShowRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
  marginTop: 32,
};

const radioButtonStyle: CSSProperties = {
  width: 18,
  height: 18,
  borderRadius: '50%',
  border: '1px solid white',
  background: 'transparent',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: 0,
};

const radioInnerStyle: CSSProperties = {
  width: 12,
  height: 12,
  borderRadius: '50%',
  background: '#00ff00',
};

const dontShowTextStyle: CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: 'white',
  letterSpacing: 1,
  textTransform: 'uppercase',
  cursor: 'pointer',
  userSelect: 'none',
  textShadow: '1px 1px 2px rgba(0, 0, 0, 1)',
};

const startButtonBase: CSSProperties = {
  width: 220,
  background: '#00ff00',
  color: 'black',
  fontSize: 20,
  fontWeight: 600,
  padding: 16,
  borderRadius: 10,
  border: 'none',
  cursor: 'pointer',
  boxShadow: '0 0 30px rgba(0, 255, 0, 0.5)',
  textTransform: 'uppercase',
  letterSpacing: 1.5,
  transition: 'all 0.3s ease-out',
};

const infoSectionStyle: CSSProperties = {
  width: '100%',
  animation: 'gameUiLoadFadeIn 0.3s ease-out',
};

const footerBase: CSSProperties = {
  position: 'absolute',
  bottom: 24,
  animation: 'gameUiLoadFadeIn 0.3s ease-out',
};

const footerImgStyle: CSSProperties = {
  width: 150,
  height: 'auto',
  objectFit: 'contain',
};

const errorContainerStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '1rem',
  animation: 'gameUiLoadFadeIn 0.3s ease-out',
};

const errorTextStyleObj: CSSProperties = {
  fontWeight: 500,
  fontSize: 12,
  color: '#ef4444',
  textAlign: 'center',
  maxWidth: 280,
};

const retryButtonBase: CSSProperties = {
  backgroundColor: 'transparent',
  color: '#808080',
  fontWeight: 500,
  fontSize: 12,
  padding: '8px 16px',
  borderRadius: 6,
  border: '1px solid #333',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  cursor: 'pointer',
  transition: 'all 0.2s ease-out',
};

/* ============================
   Sub-components
============================ */

function InfoCard({ image, title }: { image: string; title: string }) {
  return (
    <div style={infoCardStyle}>
      <div style={cardImageContainerStyle}>
        <img
          src={image}
          alt={title}
          width={161}
          height={144}
          style={cardImageStyle}
        />
      </div>
      <p style={cardTitleStyle}>{title}</p>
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
    <button
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      style={radioButtonStyle}
    >
      {checked && <div style={radioInnerStyle} />}
    </button>
  );
}

/* ============================
   Main Component
============================ */

export function LoadingScreen({
  progress,
  onStartClick,
  error,
  onRetryClick,
  storageKey,
  infoCards,
  logoSrc,
  logoAlt,
  backgroundSrc,
  footerLogoSrc,
  footerLogoAlt = 'WTF Studios',
}: LoadingScreenProps) {
  const isLoaded = progress >= 100;
  const { isMobile } = useMobileDetect();

  const [dontShowAgain, setDontShowAgain] = useState(true);
  const [showInfoSection] = useState(() => {
    if (typeof window === 'undefined') return true;
    return safeLocalStorage.getItem(storageKey) !== 'true';
  });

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
    safeLocalStorage.setItem(storageKey, String(newValue));
  }, [dontShowAgain, storageKey]);

  const cardWidth = 195;
  const gap = 16;
  const leftPadding = 32;

  const handleTouchStart = (e: ReactTouchEvent) => {
    setIsDragging(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: ReactTouchEvent) => {
    if (!isDragging) return;
    const currentX = e.touches[0].clientX;
    setDragOffset(touchStartX.current - currentX);
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const threshold = 40;
    if (dragOffset > threshold && currentSlide < infoCards.length - 1) {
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
      infoCards.length * cardWidth + (infoCards.length - 1) * gap;

    const maxScroll = Math.max(
      0,
      totalContentWidth - effectiveWidth + leftPadding * 2,
    );

    let baseTranslate = currentSlide * (cardWidth + gap);
    if (isDragging) baseTranslate += dragOffset;
    return Math.max(0, Math.min(baseTranslate, maxScroll));
  };

  const handleStartClick = () => {
    if (dontShowAgain) safeLocalStorage.setItem(storageKey, 'true');
    onStartClick?.();
  };

  const mobileStartButton: CSSProperties = isMobile
    ? { ...startButtonBase, width: 200, fontSize: 18, padding: 14 }
    : startButtonBase;

  const mobileDontShowText: CSSProperties = isMobile
    ? { ...dontShowTextStyle, fontSize: 11 }
    : dontShowTextStyle;

  const mobileFooter: CSSProperties = isMobile
    ? { ...footerBase, bottom: 16 }
    : footerBase;

  return (
    <>
      <style>{KEYFRAMES}</style>
      <div style={wrapperStyle}>
        <img
          src={backgroundSrc}
          alt=""
          role="presentation"
          style={backgroundStyle}
        />

        <div style={containerStyle}>
          <img
            src={logoSrc}
            alt={logoAlt}
            width={260}
            height={120}
            style={logoImageStyle}
          />

          <div style={loadingAreaStyle}>
            {!isLoaded ? (
              <div style={progressContainerStyle}>
                <div style={loadingTextStyle}>Loading</div>
                <div style={progressTrackStyle}>
                  <div
                    style={{
                      ...progressBarBase,
                      width: `${Math.min(100, Math.max(0, progress))}%`,
                    }}
                  />
                </div>
              </div>
            ) : error ? (
              <div style={errorContainerStyle}>
                <span style={errorTextStyleObj}>{error}</span>
                {onRetryClick && (
                  <button
                    style={retryButtonBase}
                    onClick={onRetryClick}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#808080';
                      e.currentTarget.style.color = '#fff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#333';
                      e.currentTarget.style.color = '#808080';
                    }}
                  >
                    Retry
                  </button>
                )}
              </div>
            ) : (
              <div style={loadedContentStyle}>
                {showInfoSection && (
                  <div style={infoSectionStyle}>
                    {!isMobile ? (
                      <div style={cardsRowStyle}>
                        {infoCards.map((card, index) => (
                          <InfoCard key={index} {...card} />
                        ))}
                      </div>
                    ) : (
                      <div
                        style={mobileSliderStyle}
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                      >
                        <div
                          ref={sliderRef}
                          style={{
                            ...sliderTrackBase,
                            paddingLeft: leftPadding,
                            transform: `translateX(-${getTransformValue()}px)`,
                            ...(isDragging
                              ? {}
                              : { transition: 'transform 0.5s' }),
                          }}
                        >
                          {infoCards.map((card, index) => (
                            <InfoCard key={index} {...card} />
                          ))}
                        </div>
                      </div>
                    )}

                    <div style={dontShowRowStyle}>
                      <RadioButton
                        checked={dontShowAgain}
                        onClick={handleDontShowToggle}
                      />
                      <button
                        style={{
                          ...mobileDontShowText,
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                        onClick={handleDontShowToggle}
                      >
                        Don&apos;t show again
                      </button>
                    </div>
                  </div>
                )}

                <button
                  style={mobileStartButton}
                  onClick={handleStartClick}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#32ff32';
                    e.currentTarget.style.transform = 'scale(0.98)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#00ff00';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  Start Game
                </button>
              </div>
            )}
          </div>
        </div>

        {!isLoaded && footerLogoSrc && (
          <div style={mobileFooter}>
            <img
              src={footerLogoSrc}
              alt={footerLogoAlt}
              width={150}
              height={40}
              style={footerImgStyle}
            />
          </div>
        )}
      </div>
    </>
  );
}
