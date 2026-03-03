'use client';

import { useCallback, useEffect, useRef } from 'react';

import { useAssets } from '@/context/AssetContext';
import { useSetPixiRenderer } from '@/context/PixiRendererContext';
import { ANIMATION, GAME_SETTINGS } from '@/lib/constants';
import { Application, Container, Graphics, Rectangle, Sprite } from 'pixi.js';

import styles from './FlushCanvas.module.css';

/**
 * Checks if the device is mobile based on screen width
 */
function isMobile(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

/**
 * FlushCanvas - Main game canvas component
 *
 * Renders the full-screen PixiJS canvas with:
 * - Background image
 * - Toilet seat frame
 * - Rotating vortex water animation
 *
 * Exposes the Pixi app and containers via PixiRendererContext
 * so sibling components (FallingObject, etc.) can render into them.
 */
export function FlushCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const vortexRef = useRef<Sprite | null>(null);
  const gameContainerRef = useRef<Container | null>(null);
  const itemsContainerRef = useRef<Container | null>(null);
  const particlesContainerRef = useRef<Container | null>(null);

  const assets = useAssets();
  const setRenderer = useSetPixiRenderer();

  /**
   * Calculate bowl radius based on screen dimensions
   */
  const getBowlRadius = useCallback((width: number, height: number): number => {
    const mobile = isMobile();
    const multiplier = mobile
      ? GAME_SETTINGS.BOWL_RADIUS_MULTIPLIER_MOBILE
      : GAME_SETTINGS.BOWL_RADIUS_MULTIPLIER;
    return Math.min(width, height) * multiplier;
  }, []);

  /**
   * Set up and position all game sprites (background, vortex, toilet seat)
   */
  const setupSprites = useCallback(
    (app: Application): Container => {
      const { width, height } = app.screen;
      const centerX = width / 2;
      const centerY = height / 2;
      const bowlRadius = getBowlRadius(width, height);

      // Main game container
      const gameContainer = new Container();

      // Background - covers full screen (cover behavior)
      const background = new Sprite(assets.background);
      background.anchor.set(0.5);
      background.position.set(centerX, centerY);

      const bgScaleX = width / background.texture.width;
      const bgScaleY = height / background.texture.height;
      const bgScale = Math.max(bgScaleX, bgScaleY);
      background.scale.set(bgScale);

      gameContainer.addChild(background);

      // Vortex water - positioned at center, behind toilet seat
      const vortex = new Sprite(assets.water);
      vortex.anchor.set(0.5);
      vortex.position.set(centerX, centerY);

      // Scale vortex to fit within bowl radius
      const vortexScale = (bowlRadius * 2) / vortex.texture.width;
      vortex.scale.set(vortexScale);

      // Create circular mask to clip vortex to bowl area
      const vortexMask = new Graphics();
      vortexMask.circle(centerX, centerY, bowlRadius);
      vortexMask.fill(0xffffff);
      vortex.mask = vortexMask;

      vortexRef.current = vortex;
      gameContainer.addChild(vortexMask);
      gameContainer.addChild(vortex);

      // Toilet seat - scale to fill canvas height, maintain aspect ratio
      const toiletSeat = new Sprite(assets.toiletSeat);
      toiletSeat.anchor.set(0.5);
      toiletSeat.position.set(centerX, centerY);

      // Scale toilet seat to configured percentage of canvas height
      const toiletHeight = height * GAME_SETTINGS.TOILET_HEIGHT_SCALE;
      const toiletAspectRatio =
        toiletSeat.texture.width / toiletSeat.texture.height;
      toiletSeat.height = toiletHeight;
      toiletSeat.width = toiletHeight * toiletAspectRatio;

      gameContainer.addChild(toiletSeat);

      return gameContainer;
    },
    [assets, getBowlRadius],
  );

  /**
   * Initialize PixiJS application
   */
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    let animationFrameId: number | null = null;
    let destroyed = false;

    const init = async () => {
      // Create application
      const app = new Application();
      await app.init({
        background: '#0b0b0b',
        resizeTo: container,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });

      // Check if component was unmounted during async init
      if (destroyed) {
        app.destroy(true, {
          children: true,
          texture: false,
          textureSource: false,
        });
        return;
      }

      appRef.current = app;

      // Add canvas to DOM
      container.appendChild(app.canvas);

      // Set up game sprites (background, vortex, toilet seat)
      const gameContainer = setupSprites(app);
      gameContainerRef.current = gameContainer;

      // Create shared containers for falling objects and particles
      const itemsContainer = new Container();
      const particlesContainer = new Container();
      itemsContainerRef.current = itemsContainer;
      particlesContainerRef.current = particlesContainer;

      // Create shared particle texture (small white circle)
      const particleGraphics = new Graphics();
      particleGraphics.circle(0, 0, 5);
      particleGraphics.fill({ color: 0xffffff, alpha: 1 });
      const particleTexture = app.renderer.generateTexture({
        target: particleGraphics,
        resolution: 2,
        frame: new Rectangle(-5, -5, 10, 10),
      });
      particleGraphics.destroy();

      // Z-order: gameContainer (bottom) → itemsContainer → particlesContainer (top)
      app.stage.addChild(gameContainer);
      app.stage.addChild(itemsContainer);
      app.stage.addChild(particlesContainer);

      // Publish renderer state so sibling components can access the Pixi app
      setRenderer({ app, itemsContainer, particlesContainer, particleTexture });

      // Animation loop for vortex rotation
      const animate = () => {
        if (destroyed) return;
        if (vortexRef.current) {
          vortexRef.current.rotation -= ANIMATION.VORTEX_ROTATION_SPEED;
        }
        animationFrameId = requestAnimationFrame(animate);
      };

      animate();
    };

    init();

    // Cleanup on unmount
    return () => {
      destroyed = true;
      setRenderer(null);
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      if (appRef.current) {
        appRef.current.destroy(true, {
          children: true,
          texture: false,
          textureSource: false,
        });
      }
      appRef.current = null;
      vortexRef.current = null;
      gameContainerRef.current = null;
      itemsContainerRef.current = null;
      particlesContainerRef.current = null;
    };
  }, [setupSprites, setRenderer]);

  /**
   * Handle window resize
   */
  useEffect(() => {
    let resizeTimer: ReturnType<typeof setTimeout>;

    const handleResize = () => {
      // Debounce to prevent issues during rapid layout shifts
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const app = appRef.current;
        const container = containerRef.current;
        const itemsContainer = itemsContainerRef.current;
        const particlesContainer = particlesContainerRef.current;
        if (!app || !app.renderer || !container) return;

        try {
          // Explicitly resize the renderer
          app.renderer.resize(container.clientWidth, container.clientHeight);

          // Destroy only the old game container (background, vortex, toilet seat)
          if (gameContainerRef.current) {
            app.stage.removeChild(gameContainerRef.current);
            gameContainerRef.current.destroy({ children: true });
          }

          // Rebuild game container with new dimensions
          const gameContainer = setupSprites(app);
          gameContainerRef.current = gameContainer;

          // Re-add all containers in correct z-order
          app.stage.removeChildren();
          app.stage.addChild(gameContainer);
          if (itemsContainer) app.stage.addChild(itemsContainer);
          if (particlesContainer) app.stage.addChild(particlesContainer);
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
