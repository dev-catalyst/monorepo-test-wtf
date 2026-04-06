'use client';

import { CSSProperties, useEffect, useRef, useState } from 'react';

import { useMobileDetect } from '../hooks/useMobileDetect.js';

interface IntroVideoProps {
  gameName: string;
  logoSrc: string;
  introVideo: HTMLVideoElement;
  backgroundMusic?: HTMLAudioElement;
  onVideoEnd: () => void;
}

const containerBase: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 50,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#000',
  opacity: 1,
  transition: 'opacity 0.5s ease-out',
};

const fadeOutStyle: CSSProperties = {
  opacity: 0,
};

const canvasStyle: CSSProperties = {
  width: '100%',
  height: '100%',
};

const logoContainerBase: CSSProperties = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  margin: 'auto',
  display: 'flex',
  justifyContent: 'center',
  zIndex: 10,
};

const logoStyle: CSSProperties = {
  width: '100%',
  height: 'auto',
  objectFit: 'contain',
};

export function IntroVideo({
  gameName,
  logoSrc,
  introVideo,
  backgroundMusic,
  onVideoEnd,
}: IntroVideoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const onVideoEndRef = useRef(onVideoEnd);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const { isMobile } = useMobileDetect();

  useEffect(() => {
    onVideoEndRef.current = onVideoEnd;
  }, [onVideoEnd]);

  useEffect(() => {
    const video = introVideo;
    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!video || !canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number | null = null;
    let transitionTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const getPixelRatio = () => window.devicePixelRatio || 1;

    const resize = () => {
      const dpr = getPixelRatio();
      const displayWidth = container.clientWidth;
      const displayHeight = container.clientHeight;

      canvas.width = Math.round(displayWidth * dpr);
      canvas.height = Math.round(displayHeight * dpr);

      canvas.style.width = `${displayWidth}px`;
      canvas.style.height = `${displayHeight}px`;

      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const handleVideoEnd = () => {
      setIsFadingOut(true);
      transitionTimeoutId = setTimeout(() => {
        onVideoEndRef.current();
      }, 600);
    };

    const startBackgroundMusic = () => {
      if (backgroundMusic) {
        backgroundMusic.loop = true;
        backgroundMusic.volume = 0.5;
        backgroundMusic.play().catch(() => {
          // Audio autoplay prevented, will try on user interaction
        });
      }
    };

    video.currentTime = 0;
    video
      .play()
      .then(() => {
        startBackgroundMusic();
      })
      .catch((err: unknown) => {
        console.log('Video autoplay prevented:', err);
        const playOnClick = () => {
          video.play();
          startBackgroundMusic();
          document.removeEventListener('click', playOnClick);
        };
        document.addEventListener('click', playOnClick, { once: true });
      });

    const drawVideoFrame = () => {
      if (video.paused || video.ended) {
        return;
      }

      const dpr = getPixelRatio();
      const displayWidth = container.clientWidth;
      const displayHeight = container.clientHeight;

      const vW = video.videoWidth || 1920;
      const vH = video.videoHeight || 1080;
      const vRatio = vW / vH;
      const canvasRatio = displayWidth / displayHeight;

      let renderW: number, renderH: number, renderX: number, renderY: number;

      if (canvasRatio > vRatio) {
        renderW = displayWidth;
        renderH = displayWidth / vRatio;
        renderX = 0;
        renderY = (displayHeight - renderH) / 2;
      } else {
        renderH = displayHeight;
        renderW = displayHeight * vRatio;
        renderY = 0;
        renderX = (displayWidth - renderW) / 2;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, displayWidth, displayHeight);
      ctx.drawImage(video, renderX, renderY, renderW, renderH);

      animationFrameId = requestAnimationFrame(drawVideoFrame);
    };

    const handleVideoPlay = () => {
      drawVideoFrame();
    };

    video.addEventListener('play', handleVideoPlay);
    video.addEventListener('ended', handleVideoEnd);

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      if (transitionTimeoutId !== null) {
        clearTimeout(transitionTimeoutId);
      }
      window.removeEventListener('resize', resize);
      video.removeEventListener('play', handleVideoPlay);
      video.removeEventListener('ended', handleVideoEnd);
      video.pause();
    };
  }, [introVideo, backgroundMusic]);

  const logoContainerStyle: CSSProperties = {
    ...logoContainerBase,
    width: isMobile ? 230 : 506,
  };

  return (
    <div
      ref={containerRef}
      style={{ ...containerBase, ...(isFadingOut ? fadeOutStyle : {}) }}
    >
      <canvas ref={canvasRef} style={canvasStyle} />
      <div style={logoContainerStyle}>
        <img
          src={logoSrc}
          alt={`${gameName} Logo`}
          width={260}
          height={130}
          style={logoStyle}
        />
      </div>
    </div>
  );
}
