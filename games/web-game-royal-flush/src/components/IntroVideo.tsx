'use client';

import { useEffect, useRef, useState } from 'react';

import Image from 'next/image';

import { useAssets } from '@/context/AssetContext';
import { ASSETS } from '@/lib/constants';

import styles from './IntroVideo.module.css';

interface IntroVideoProps {
  onVideoEnd: () => void;
}

export function IntroVideo({ onVideoEnd }: IntroVideoProps) {
  const { introVideo, sounds } = useAssets();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const onVideoEndRef = useRef(onVideoEnd);
  const [isFadingOut, setIsFadingOut] = useState(false);

  // Keep ref in sync with prop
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

    let animationFrameId: number;
    let transitionTimeoutId: ReturnType<typeof setTimeout>;

    // Handle retina displays
    const getPixelRatio = () => window.devicePixelRatio || 1;

    // Set canvas size with retina support
    const resize = () => {
      const dpr = getPixelRatio();
      const displayWidth = container.clientWidth;
      const displayHeight = container.clientHeight;

      // Set canvas buffer size (actual pixels)
      canvas.width = Math.round(displayWidth * dpr);
      canvas.height = Math.round(displayHeight * dpr);

      // Set CSS display size
      canvas.style.width = `${displayWidth}px`;
      canvas.style.height = `${displayHeight}px`;

      // Scale context for retina
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    // Handle video end with fade-out transition
    const handleVideoEnd = () => {
      setIsFadingOut(true);
      // Wait for fade-out animation to complete before removing
      transitionTimeoutId = setTimeout(() => {
        onVideoEndRef.current();
      }, 600);
    };

    // Start background music
    const startBackgroundMusic = () => {
      if (sounds.backgroundMusic) {
        sounds.backgroundMusic.loop = true;
        sounds.backgroundMusic.volume = 0.5;
        sounds.backgroundMusic.play().catch(() => {
          // Audio autoplay prevented, will try on user interaction
        });
      }
    };

    // Reset video to start and play
    video.currentTime = 0;
    video
      .play()
      .then(() => {
        // Video started, also start background music
        startBackgroundMusic();
      })
      .catch((err) => {
        console.log('Video autoplay prevented:', err);
        // Fallback: play on user interaction
        const playOnClick = () => {
          video.play();
          startBackgroundMusic();
          document.removeEventListener('click', playOnClick);
        };
        document.addEventListener('click', playOnClick, { once: true });
      });

    // Draw video frames to canvas (cover mode)
    const drawVideoFrame = () => {
      // Only continue animation loop if video is playing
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

      // Cover mode: fill entire canvas, crop if needed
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

      // Reset transform and clear
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, displayWidth, displayHeight);
      ctx.drawImage(video, renderX, renderY, renderW, renderH);

      // Schedule next frame only if video is still playing
      animationFrameId = requestAnimationFrame(drawVideoFrame);
    };

    drawVideoFrame();

    video.addEventListener('ended', handleVideoEnd);

    return () => {
      window.removeEventListener('resize', resize);
      video.removeEventListener('ended', handleVideoEnd);
      cancelAnimationFrame(animationFrameId);
      clearTimeout(transitionTimeoutId);
      video.pause();
    };
  }, [introVideo, sounds]);

  return (
    <div
      ref={containerRef}
      className={`${styles.container} ${isFadingOut ? styles.fadeOut : ''}`}
    >
      <canvas ref={canvasRef} className={styles.canvas} />
      <div className={styles.logoContainer}>
        <Image
          src={ASSETS.LOGO}
          alt="Royal Flush"
          width={260}
          height={130}
          className={styles.logo}
          priority
        />
      </div>
    </div>
  );
}
