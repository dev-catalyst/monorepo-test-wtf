# Shared Game Code Extraction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract duplicated code from `web-game-ladyboy` and `web-game-royal-flush` into `libs/game-ui/` so both games import shared hooks, contexts, and components from a single source.

**Architecture:** Factory pattern for generic contexts (`createAssetContext`, `createPixiRendererContext`). Direct moves for hooks and Providers. Parameterized components (`GameHeader`, `GameFooter`, `IntroVideo`) accept game-specific values as props. Add `next` as optional peer dependency for `next/image` usage.

**Tech Stack:** React 19, TypeScript, Vite (library build), CSS Modules, Next.js (peer dep)

---

## File Structure

### New files in `libs/game-ui/src/`

| File | Responsibility |
|------|----------------|
| `hooks/useMobileDetect.ts` | Breakpoint-based device detection (mobile/tablet/desktop) |
| `hooks/usePageVisibility.ts` | Page visibility change callbacks |
| `contexts/AssetContext.ts` | Factory: `createAssetContext<T>()` — typed asset provider + hook |
| `contexts/PixiRendererContext.ts` | Factory: `createPixiRendererContext<T>()` — typed renderer provider + hooks |
| `providers/Providers.tsx` | ThemeProvider wrapper with defaultTheme |
| `components/GameHeader.tsx` | Game logo header, accepts `gameName` + `logoSrc` props |
| `components/GameHeader.module.css` | Header styles |
| `components/GameFooter.tsx` | Footer wrapper, accepts `children` prop |
| `components/GameFooter.module.css` | Footer styles |
| `components/IntroVideo.tsx` | Intro video canvas player, accepts video/audio/logo as props |
| `components/IntroVideo.module.css` | IntroVideo styles |

### Modified files

| File | Change |
|------|--------|
| `libs/game-ui/src/index.ts` | Add new exports |
| `libs/game-ui/src/hooks/index.ts` | Add hook re-exports |
| `libs/game-ui/package.json` | Add `next` optional peer dep |
| `libs/game-ui/vite.config.mts` | Add `next`, `next/image` to rollup externals |

### Files deleted from each game after migration

| From `web-game-ladyboy/src/` | From `web-game-royal-flush/src/` |
|-------------------------------|----------------------------------|
| `hooks/useMobileDetect.ts` | `hooks/useMobileDetect.ts` |
| `hooks/usePageVisibility.ts` | `hooks/usePageVisibility.ts` |
| `context/AssetContext.tsx` | `context/AssetContext.tsx` |
| `context/PixiRendererContext.tsx` | `context/PixiRendererContext.tsx` |
| `components/Providers.tsx` | `components/Providers.tsx` |
| `components/GameHeader.tsx` | `components/GameHeader.tsx` |
| `components/GameHeader.module.css` | `components/GameHeader.module.css` |
| `components/GameFooter.tsx` | `components/GameFooter.tsx` |
| `components/GameFooter.module.css` | `components/GameFooter.module.css` |
| `components/IntroVideo.tsx` | `components/IntroVideo.tsx` |
| `components/IntroVideo.module.css` | `components/IntroVideo.module.css` |

### New thin wrapper files in each game

| File | Purpose |
|------|---------|
| `games/web-game-ladyboy/src/context/AssetContext.ts` | `createAssetContext<GameAssets>()` |
| `games/web-game-ladyboy/src/context/PixiRendererContext.ts` | `createPixiRendererContext<LadyboyGameRenderer>()` |
| `games/web-game-royal-flush/src/context/AssetContext.ts` | `createAssetContext<GameAssets>()` |
| `games/web-game-royal-flush/src/context/PixiRendererContext.ts` | `createPixiRendererContext<PixiGameRenderer>()` |

---

## Task 1: Extract hooks to game-ui

**Files:**
- Create: `libs/game-ui/src/hooks/useMobileDetect.ts`
- Create: `libs/game-ui/src/hooks/usePageVisibility.ts`
- Modify: `libs/game-ui/src/hooks/index.ts`

- [ ] **Step 1: Create useMobileDetect.ts in game-ui**

Copy from either game (files are identical):

```ts
// libs/game-ui/src/hooks/useMobileDetect.ts
import { useEffect, useState } from 'react';

const MOBILE_BREAKPOINT = 600;
const TABLET_BREAKPOINT = 1199;

export function useMobileDetect() {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= MOBILE_BREAKPOINT;
  });
  const [isTablet, setIsTablet] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth > MOBILE_BREAKPOINT &&
      window.innerWidth <= TABLET_BREAKPOINT
    );
  });
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth > TABLET_BREAKPOINT;
  });

  useEffect(() => {
    const checkDeviceType = () => {
      const width = window.innerWidth;
      setIsMobile(width <= MOBILE_BREAKPOINT);
      setIsTablet(width > MOBILE_BREAKPOINT && width <= TABLET_BREAKPOINT);
      setIsDesktop(width > TABLET_BREAKPOINT);
    };

    checkDeviceType();

    window.addEventListener('resize', checkDeviceType);
    window.addEventListener('orientationchange', checkDeviceType);

    return () => {
      window.removeEventListener('resize', checkDeviceType);
      window.removeEventListener('orientationchange', checkDeviceType);
    };
  }, []);

  return { isMobile, isTablet, isDesktop };
}
```

- [ ] **Step 2: Create usePageVisibility.ts in game-ui**

```ts
// libs/game-ui/src/hooks/usePageVisibility.ts
import { useEffect, useRef } from 'react';

interface UsePageVisibilityOptions {
  onHidden: () => void;
  onVisible: () => void;
}

export function usePageVisibility({
  onHidden,
  onVisible,
}: UsePageVisibilityOptions) {
  const onHiddenRef = useRef(onHidden);
  const onVisibleRef = useRef(onVisible);

  useEffect(() => {
    onHiddenRef.current = onHidden;
    onVisibleRef.current = onVisible;
  }, [onHidden, onVisible]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        onHiddenRef.current();
      } else {
        onVisibleRef.current();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);
}
```

- [ ] **Step 3: Update hooks/index.ts**

```ts
// libs/game-ui/src/hooks/index.ts
export { useInitializeGameStore, type InitialGameData } from './useInitializeGameStore.js';
export { useMobileDetect } from './useMobileDetect.js';
export { usePageVisibility } from './usePageVisibility.js';
```

- [ ] **Step 4: Verify build**

Run: `npx nx build @wtfstudios/game-ui`
Expected: BUILD SUCCESS

- [ ] **Step 5: Commit**

```bash
git add libs/game-ui/src/hooks/
git commit -m "feat(game-ui): extract useMobileDetect and usePageVisibility hooks"
```

---

## Task 2: Add createAssetContext factory to game-ui

**Files:**
- Create: `libs/game-ui/src/contexts/AssetContext.ts`

- [ ] **Step 1: Create the factory**

```ts
// libs/game-ui/src/contexts/AssetContext.ts
'use client';

import { ReactNode, createContext, useContext } from 'react';

export function createAssetContext<T>() {
  const AssetContext = createContext<T | null>(null);

  function AssetProvider({ assets, children }: { assets: T; children: ReactNode }) {
    return (
      <AssetContext.Provider value={assets}>{children}</AssetContext.Provider>
    );
  }

  function useAssets(): T {
    const context = useContext(AssetContext);
    if (!context) {
      throw new Error('useAssets must be used within an AssetProvider');
    }
    return context;
  }

  return { AssetProvider, useAssets };
}
```

- [ ] **Step 2: Verify build**

Run: `npx nx build @wtfstudios/game-ui`
Expected: BUILD SUCCESS

- [ ] **Step 3: Commit**

```bash
git add libs/game-ui/src/contexts/
git commit -m "feat(game-ui): add createAssetContext factory"
```

---

## Task 3: Add createPixiRendererContext factory to game-ui

**Files:**
- Create: `libs/game-ui/src/contexts/PixiRendererContext.ts`

- [ ] **Step 1: Create the factory**

```ts
// libs/game-ui/src/contexts/PixiRendererContext.ts
'use client';

import { ReactNode, createContext, useContext, useState } from 'react';

export function createPixiRendererContext<T>() {
  const PixiRendererContext = createContext<T | null>(null);
  const PixiRendererSetterContext = createContext<
    ((r: T | null) => void) | null
  >(null);

  function PixiRendererProvider({ children }: { children: ReactNode }) {
    const [renderer, setRenderer] = useState<T | null>(null);

    return (
      <PixiRendererSetterContext.Provider value={setRenderer}>
        <PixiRendererContext.Provider value={renderer}>
          {children}
        </PixiRendererContext.Provider>
      </PixiRendererSetterContext.Provider>
    );
  }

  function usePixiRenderer() {
    return useContext(PixiRendererContext);
  }

  function useSetPixiRenderer() {
    const setter = useContext(PixiRendererSetterContext);
    if (!setter)
      throw new Error('useSetPixiRenderer must be inside PixiRendererProvider');
    return setter;
  }

  return { PixiRendererProvider, usePixiRenderer, useSetPixiRenderer };
}
```

- [ ] **Step 2: Verify build**

Run: `npx nx build @wtfstudios/game-ui`
Expected: BUILD SUCCESS

- [ ] **Step 3: Commit**

```bash
git add libs/game-ui/src/contexts/
git commit -m "feat(game-ui): add createPixiRendererContext factory"
```

---

## Task 4: Move Providers to game-ui

**Files:**
- Create: `libs/game-ui/src/providers/Providers.tsx`
- Modify: `libs/game-ui/src/providers/index.ts`

- [ ] **Step 1: Create Providers.tsx in game-ui**

```tsx
// libs/game-ui/src/providers/Providers.tsx
'use client';

import { ReactNode } from 'react';

import { ThemeProvider } from '../theme/ThemeProvider.js';
import { defaultTheme } from '../theme/defaults/defaultTheme.js';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return <ThemeProvider theme={defaultTheme}>{children}</ThemeProvider>;
}
```

- [ ] **Step 2: Update providers/index.ts**

Add to existing exports in `libs/game-ui/src/providers/index.ts`:

```ts
export { GameProvider, useGameClient } from './GameProvider.js';
export type { GameProviderProps } from './types.js';
export { Providers } from './Providers.js';
```

- [ ] **Step 3: Verify build**

Run: `npx nx build @wtfstudios/game-ui`
Expected: BUILD SUCCESS

- [ ] **Step 4: Commit**

```bash
git add libs/game-ui/src/providers/
git commit -m "feat(game-ui): extract Providers component"
```

---

## Task 5: Add GameHeader, GameFooter components to game-ui

**Files:**
- Create: `libs/game-ui/src/components/GameHeader.tsx`
- Create: `libs/game-ui/src/components/GameHeader.module.css`
- Create: `libs/game-ui/src/components/GameFooter.tsx`
- Create: `libs/game-ui/src/components/GameFooter.module.css`
- Modify: `libs/game-ui/src/components/index.ts`
- Modify: `libs/game-ui/package.json`
- Modify: `libs/game-ui/vite.config.mts`

- [ ] **Step 1: Add `next` as optional peer dependency**

Update `libs/game-ui/package.json` — add `next` to `peerDependencies`:

```json
{
  "peerDependencies": {
    "@wtfstudios/game-client": "*",
    "next": ">=14.0.0",
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0",
    "zustand": ">=4.0.0"
  },
  "peerDependenciesMeta": {
    "next": {
      "optional": true
    }
  }
}
```

- [ ] **Step 2: Add `next` and `next/image` to Vite rollup externals**

In `libs/game-ui/vite.config.mts`, update `rollupOptions.external`:

```ts
external: [
  'react',
  'react-dom',
  'react/jsx-runtime',
  '@wtfstudios/game-client',
  '@wtfstudios/game-client/react',
  'zustand',
  'next/image',
],
```

- [ ] **Step 3: Create GameHeader component**

```tsx
// libs/game-ui/src/components/GameHeader.tsx
'use client';

import Image from 'next/image';

import styles from './GameHeader.module.css';

interface GameHeaderProps {
  gameName: string;
  logoSrc: string;
}

export function GameHeader({ gameName, logoSrc }: GameHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.logoContainer}>
        <Image
          src={logoSrc}
          alt={`${gameName} Logo`}
          width={260}
          height={130}
          className={styles.logo}
          priority
        />
      </div>
    </header>
  );
}
```

- [ ] **Step 4: Create GameHeader.module.css**

```css
/* libs/game-ui/src/components/GameHeader.module.css */
.header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  pointer-events: none;
}

.logoContainer {
  display: flex;
  justify-content: center;
  padding-top: 2rem;
  width: 300px;
  margin: auto;
}

.logo {
  width: 100%;
  height: auto;
  object-fit: contain;
  pointer-events: auto;
}

@media (max-width: 767px) {
  .logoContainer {
    width: 190px;
    padding-top: 0.5rem;
  }
}
```

- [ ] **Step 5: Create GameFooter component**

```tsx
// libs/game-ui/src/components/GameFooter.tsx
'use client';

import { ReactNode } from 'react';

import styles from './GameFooter.module.css';

interface GameFooterProps {
  children: ReactNode;
}

export function GameFooter({ children }: GameFooterProps) {
  return (
    <footer className={styles.footer}>
      {children}
    </footer>
  );
}
```

- [ ] **Step 6: Create GameFooter.module.css**

```css
/* libs/game-ui/src/components/GameFooter.module.css */
.footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 99;
}

@media (max-width: 767px) {
  .footer {
    display: flex;
    order: 2;
  }
}
```

- [ ] **Step 7: Update components/index.ts**

```ts
// libs/game-ui/src/components/index.ts
export { GameHeader } from './GameHeader.js';
export { GameFooter } from './GameFooter.js';
```

- [ ] **Step 8: Verify build**

Run: `npx nx build @wtfstudios/game-ui`
Expected: BUILD SUCCESS

- [ ] **Step 9: Commit**

```bash
git add libs/game-ui/src/components/ libs/game-ui/package.json libs/game-ui/vite.config.mts
git commit -m "feat(game-ui): extract GameHeader and GameFooter components"
```

---

## Task 6: Add IntroVideo component to game-ui

**Files:**
- Create: `libs/game-ui/src/components/IntroVideo.tsx`
- Create: `libs/game-ui/src/components/IntroVideo.module.css`
- Modify: `libs/game-ui/src/components/index.ts`

- [ ] **Step 1: Create IntroVideo component**

Based on the ladyboy version (better lifecycle handling). Accepts video, audio, and logo as props instead of using AssetContext:

```tsx
// libs/game-ui/src/components/IntroVideo.tsx
'use client';

import { useEffect, useRef, useState } from 'react';

import Image from 'next/image';

import styles from './IntroVideo.module.css';

interface IntroVideoProps {
  gameName: string;
  logoSrc: string;
  introVideo: HTMLVideoElement;
  backgroundMusic?: HTMLAudioElement;
  onVideoEnd: () => void;
}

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
      if (animationFrameId) {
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

  return (
    <div
      ref={containerRef}
      className={`${styles.container} ${isFadingOut ? styles.fadeOut : ''}`}
    >
      <canvas ref={canvasRef} className={styles.canvas} />
      <div className={styles.logoContainer}>
        <Image
          src={logoSrc}
          alt={`${gameName} Logo`}
          width={260}
          height={130}
          className={styles.logo}
          priority
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create IntroVideo.module.css**

```css
/* libs/game-ui/src/components/IntroVideo.module.css */
.container {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #000;
  opacity: 1;
  transition: opacity 0.5s ease-out;
}

.fadeOut {
  opacity: 0;
}

.canvas {
  width: 100%;
  height: 100%;
}

.logoContainer {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  margin: auto;
  display: flex;
  justify-content: center;
  width: 506px;
  z-index: 10;
}

.logo {
  width: 100%;
  height: auto;
  object-fit: contain;
}

@media (max-width: 767px) {
  .logoContainer {
    width: 230px;
  }
}
```

- [ ] **Step 3: Update components/index.ts**

```ts
// libs/game-ui/src/components/index.ts
export { GameHeader } from './GameHeader.js';
export { GameFooter } from './GameFooter.js';
export { IntroVideo } from './IntroVideo.js';
```

- [ ] **Step 4: Verify build**

Run: `npx nx build @wtfstudios/game-ui`
Expected: BUILD SUCCESS

- [ ] **Step 5: Commit**

```bash
git add libs/game-ui/src/components/
git commit -m "feat(game-ui): extract IntroVideo component"
```

---

## Task 7: Update game-ui exports

**Files:**
- Modify: `libs/game-ui/src/index.ts`

- [ ] **Step 1: Add all new exports to index.ts**

Append to existing exports in `libs/game-ui/src/index.ts`:

```ts
// Hooks
export { useMobileDetect } from './hooks/useMobileDetect.js';
export { usePageVisibility } from './hooks/usePageVisibility.js';

// Contexts (factories)
export { createAssetContext } from './contexts/AssetContext.js';
export { createPixiRendererContext } from './contexts/PixiRendererContext.js';

// Providers
export { Providers } from './providers/Providers.js';

// Components
export { GameHeader } from './components/GameHeader.js';
export { GameFooter } from './components/GameFooter.js';
export { IntroVideo } from './components/IntroVideo.js';
```

- [ ] **Step 2: Verify build**

Run: `npx nx build @wtfstudios/game-ui`
Expected: BUILD SUCCESS

- [ ] **Step 3: Commit**

```bash
git add libs/game-ui/src/index.ts
git commit -m "feat(game-ui): export all shared hooks, contexts, and components"
```

---

## Task 8: Migrate web-game-ladyboy to shared code

**Files:**
- Rewrite: `games/web-game-ladyboy/src/context/AssetContext.tsx` → thin wrapper
- Rewrite: `games/web-game-ladyboy/src/context/PixiRendererContext.tsx` → thin wrapper
- Delete: `games/web-game-ladyboy/src/hooks/useMobileDetect.ts`
- Delete: `games/web-game-ladyboy/src/hooks/usePageVisibility.ts`
- Delete: `games/web-game-ladyboy/src/components/Providers.tsx`
- Delete: `games/web-game-ladyboy/src/components/GameHeader.tsx`
- Delete: `games/web-game-ladyboy/src/components/GameHeader.module.css`
- Delete: `games/web-game-ladyboy/src/components/GameFooter.tsx`
- Delete: `games/web-game-ladyboy/src/components/GameFooter.module.css`
- Delete: `games/web-game-ladyboy/src/components/IntroVideo.tsx`
- Delete: `games/web-game-ladyboy/src/components/IntroVideo.module.css`
- Modify: imports in files that reference the deleted files

- [ ] **Step 1: Replace AssetContext with thin wrapper**

Replace the full file with a factory call:

```ts
// games/web-game-ladyboy/src/context/AssetContext.tsx
'use client';

import { createAssetContext } from '@wtfstudios/game-ui';

import { GameAssets } from '../lib/assetLoader';

export const { AssetProvider, useAssets } = createAssetContext<GameAssets>();
```

- [ ] **Step 2: Replace PixiRendererContext with thin wrapper**

```ts
// games/web-game-ladyboy/src/context/PixiRendererContext.tsx
'use client';

import { createPixiRendererContext } from '@wtfstudios/game-ui';

import { LadyboyGameRenderer } from '@/lib/pixiRenderUtils';

export const { PixiRendererProvider, usePixiRenderer, useSetPixiRenderer } =
  createPixiRendererContext<LadyboyGameRenderer>();
```

- [ ] **Step 3: Delete local hooks**

```bash
rm games/web-game-ladyboy/src/hooks/useMobileDetect.ts
rm games/web-game-ladyboy/src/hooks/usePageVisibility.ts
```

- [ ] **Step 4: Update hook imports across ladyboy**

Find all files importing from local hooks and update to `@wtfstudios/game-ui`:

Search: `from '@/hooks/useMobileDetect'` or `from '../hooks/useMobileDetect'`
Replace with: `from '@wtfstudios/game-ui'`

Search: `from '@/hooks/usePageVisibility'` or `from '../hooks/usePageVisibility'`
Replace with: `from '@wtfstudios/game-ui'`

Run: `grep -r "hooks/useMobileDetect\|hooks/usePageVisibility" games/web-game-ladyboy/src/` to find all import sites and update each one.

- [ ] **Step 5: Delete local Providers and update imports**

```bash
rm games/web-game-ladyboy/src/components/Providers.tsx
```

Find all files importing `Providers` from the local path and update:

Search: `from './Providers'` or `from '../components/Providers'` or `from '@/components/Providers'`
Replace with: `from '@wtfstudios/game-ui'`

- [ ] **Step 6: Delete local GameHeader and update imports**

```bash
rm games/web-game-ladyboy/src/components/GameHeader.tsx
rm games/web-game-ladyboy/src/components/GameHeader.module.css
```

Find all files importing `GameHeader` and update:

Search: `from './GameHeader'` or `from '@/components/GameHeader'`
Replace with: `from '@wtfstudios/game-ui'`

At each call site, add the required props:

```tsx
// Before:
<GameHeader />

// After:
import { ASSETS } from '@/lib/constants';
<GameHeader gameName="Ladyboy" logoSrc={ASSETS.LOGO} />
```

- [ ] **Step 7: Delete local GameFooter and update imports**

```bash
rm games/web-game-ladyboy/src/components/GameFooter.tsx
rm games/web-game-ladyboy/src/components/GameFooter.module.css
```

Find all files importing `GameFooter` and update:

Search: `from './GameFooter'` or `from '@/components/GameFooter'`
Replace with: `from '@wtfstudios/game-ui'`

At each call site, wrap GameControls as children:

```tsx
// Before:
<GameFooter />

// After:
import { GameFooter } from '@wtfstudios/game-ui';
import { GameControls } from './game-controls';

<GameFooter>
  <GameControls />
</GameFooter>
```

- [ ] **Step 8: Delete local IntroVideo and update imports**

```bash
rm games/web-game-ladyboy/src/components/IntroVideo.tsx
rm games/web-game-ladyboy/src/components/IntroVideo.module.css
```

Find all files importing `IntroVideo` and update:

Search: `from './IntroVideo'` or `from '@/components/IntroVideo'`
Replace with: `from '@wtfstudios/game-ui'`

At each call site, pass the required props:

```tsx
// Before:
import { useAssets } from '@/context/AssetContext';
<IntroVideo onVideoEnd={handleVideoEnd} />

// After:
import { IntroVideo } from '@wtfstudios/game-ui';
import { useAssets } from '@/context/AssetContext';
import { ASSETS } from '@/lib/constants';

const { introVideo, sounds } = useAssets();
<IntroVideo
  gameName="Ladyboy"
  logoSrc={ASSETS.LOGO}
  introVideo={introVideo}
  backgroundMusic={sounds.backgroundMusic}
  onVideoEnd={handleVideoEnd}
/>
```

- [ ] **Step 9: Verify build**

Run: `npx nx build web-game-ladyboy`
Expected: BUILD SUCCESS with no type errors

- [ ] **Step 10: Commit**

```bash
git add games/web-game-ladyboy/
git commit -m "refactor(web-game-ladyboy): migrate to shared game-ui code"
```

---

## Task 9: Migrate web-game-royal-flush to shared code

**Files:**
- Rewrite: `games/web-game-royal-flush/src/context/AssetContext.tsx` → thin wrapper
- Rewrite: `games/web-game-royal-flush/src/context/PixiRendererContext.tsx` → thin wrapper
- Delete: `games/web-game-royal-flush/src/hooks/useMobileDetect.ts`
- Delete: `games/web-game-royal-flush/src/hooks/usePageVisibility.ts`
- Delete: `games/web-game-royal-flush/src/components/Providers.tsx`
- Delete: `games/web-game-royal-flush/src/components/GameHeader.tsx`
- Delete: `games/web-game-royal-flush/src/components/GameHeader.module.css`
- Delete: `games/web-game-royal-flush/src/components/GameFooter.tsx`
- Delete: `games/web-game-royal-flush/src/components/GameFooter.module.css`
- Delete: `games/web-game-royal-flush/src/components/IntroVideo.tsx`
- Delete: `games/web-game-royal-flush/src/components/IntroVideo.module.css`
- Modify: imports in files that reference the deleted files

- [ ] **Step 1: Replace AssetContext with thin wrapper**

```ts
// games/web-game-royal-flush/src/context/AssetContext.tsx
'use client';

import { createAssetContext } from '@wtfstudios/game-ui';

import { GameAssets } from '../lib/assetLoader';

export const { AssetProvider, useAssets } = createAssetContext<GameAssets>();
```

- [ ] **Step 2: Replace PixiRendererContext with thin wrapper**

```ts
// games/web-game-royal-flush/src/context/PixiRendererContext.tsx
'use client';

import { createPixiRendererContext } from '@wtfstudios/game-ui';

import { PixiGameRenderer } from '@/lib/pixiRenderUtils';

export const { PixiRendererProvider, usePixiRenderer, useSetPixiRenderer } =
  createPixiRendererContext<PixiGameRenderer>();
```

- [ ] **Step 3: Delete local hooks**

```bash
rm games/web-game-royal-flush/src/hooks/useMobileDetect.ts
rm games/web-game-royal-flush/src/hooks/usePageVisibility.ts
```

- [ ] **Step 4: Update hook imports across royal-flush**

Find all files importing from local hooks and update to `@wtfstudios/game-ui`:

Search: `from '@/hooks/useMobileDetect'` or `from '../hooks/useMobileDetect'`
Replace with: `from '@wtfstudios/game-ui'`

Search: `from '@/hooks/usePageVisibility'` or `from '../hooks/usePageVisibility'`
Replace with: `from '@wtfstudios/game-ui'`

Run: `grep -r "hooks/useMobileDetect\|hooks/usePageVisibility" games/web-game-royal-flush/src/` to find all import sites and update each one.

- [ ] **Step 5: Delete local Providers and update imports**

```bash
rm games/web-game-royal-flush/src/components/Providers.tsx
```

Find all files importing `Providers` from the local path and update to `from '@wtfstudios/game-ui'`.

- [ ] **Step 6: Delete local GameHeader and update imports**

```bash
rm games/web-game-royal-flush/src/components/GameHeader.tsx
rm games/web-game-royal-flush/src/components/GameHeader.module.css
```

Update all import sites. At each call site, add the required props:

```tsx
import { ASSETS } from '@/lib/constants';
<GameHeader gameName="Royal Flush" logoSrc={ASSETS.LOGO} />
```

- [ ] **Step 7: Delete local GameFooter and update imports**

```bash
rm games/web-game-royal-flush/src/components/GameFooter.tsx
rm games/web-game-royal-flush/src/components/GameFooter.module.css
```

Update all import sites. Wrap GameControls as children:

```tsx
import { GameFooter } from '@wtfstudios/game-ui';
import { GameControls } from './game-controls';

<GameFooter>
  <GameControls />
</GameFooter>
```

- [ ] **Step 8: Delete local IntroVideo and update imports**

```bash
rm games/web-game-royal-flush/src/components/IntroVideo.tsx
rm games/web-game-royal-flush/src/components/IntroVideo.module.css
```

Update all import sites. Pass the required props:

```tsx
import { IntroVideo } from '@wtfstudios/game-ui';
import { useAssets } from '@/context/AssetContext';
import { ASSETS } from '@/lib/constants';

const { introVideo, sounds } = useAssets();
<IntroVideo
  gameName="Royal Flush"
  logoSrc={ASSETS.LOGO}
  introVideo={introVideo}
  backgroundMusic={sounds.backgroundMusic}
  onVideoEnd={handleVideoEnd}
/>
```

- [ ] **Step 9: Verify build**

Run: `npx nx build web-game-royal-flush`
Expected: BUILD SUCCESS with no type errors

- [ ] **Step 10: Commit**

```bash
git add games/web-game-royal-flush/
git commit -m "refactor(web-game-royal-flush): migrate to shared game-ui code"
```

---

## Task 10: Final verification

- [ ] **Step 1: Build all affected projects**

```bash
npx nx build @wtfstudios/game-ui && npx nx build web-game-ladyboy && npx nx build web-game-royal-flush
```

Expected: All three builds succeed.

- [ ] **Step 2: Run lint**

```bash
npx nx lint @wtfstudios/game-ui && npx nx lint web-game-ladyboy && npx nx lint web-game-royal-flush
```

Expected: No new errors (pre-existing warnings are OK).

- [ ] **Step 3: Run tests if any exist**

```bash
npx nx test @wtfstudios/game-ui
npx nx test web-game-ladyboy
npx nx test web-game-royal-flush
```

Expected: All tests pass.

- [ ] **Step 4: Verify no leftover local copies**

```bash
# These should all return empty:
find games/web-game-ladyboy/src/hooks -name 'useMobileDetect*' -o -name 'usePageVisibility*' 2>/dev/null
find games/web-game-royal-flush/src/hooks -name 'useMobileDetect*' -o -name 'usePageVisibility*' 2>/dev/null
```

- [ ] **Step 5: Commit any remaining fixes**

If any fixes were needed during verification, commit them:

```bash
git add -A
git commit -m "fix: resolve build/lint issues from shared code extraction"
```
