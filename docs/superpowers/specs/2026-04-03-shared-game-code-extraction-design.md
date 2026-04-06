# Shared Game Code Extraction to `libs/game-ui/`

**Date:** 2026-04-03
**Branch:** WTF-199-Ladyboy-Game-UI
**PR:** #234

## Problem

~60% of `web-game-ladyboy` is copy-pasted from `web-game-royal-flush`. This causes drift between games and makes adding future games unnecessarily expensive.

## Scope

Extract the verified-identical and trivially-parameterizable files into `libs/game-ui/`. Each game keeps only game-specific code (renderer, canvas, store, constants, round manager).

## Files to Extract

### Direct moves (100% identical)

| Source file (in both games) | Target in `libs/game-ui/src/` |
|-----------------------------|-------------------------------|
| `hooks/useMobileDetect.ts` | `hooks/useMobileDetect.ts` |
| `hooks/usePageVisibility.ts` | `hooks/usePageVisibility.ts` |
| `context/AssetContext.tsx` | `contexts/AssetContext.tsx` |
| `components/Providers.tsx` | `providers/Providers.tsx` |
| `components/GameFooter.tsx` | `components/GameFooter.tsx` |

### Genericized before moving

| File | Change | Target |
|------|--------|--------|
| `context/PixiRendererContext.tsx` | Factory function with generic type parameter | `contexts/PixiRendererContext.tsx` |
| `components/GameHeader.tsx` | Accept `gameName` prop for alt text | `components/GameHeader.tsx` |
| `components/IntroVideo.tsx` | Use ladyboy version (better lifecycle handling), accept `gameName` prop | `components/IntroVideo.tsx` |

## Design Details

### Generic PixiRendererContext

Both games define identical context logic but with different renderer types. Extract as a factory:

```tsx
// libs/game-ui/src/contexts/PixiRendererContext.tsx

export function createPixiRendererContext<T>() {
  const PixiRendererContext = createContext<{
    renderer: T | null;
    setRenderer: (renderer: T | null) => void;
  }>({
    renderer: null,
    setRenderer: () => {},
  });

  function PixiRendererProvider({ children }: { children: React.ReactNode }) {
    const [renderer, setRenderer] = useState<T | null>(null);
    return (
      <PixiRendererContext.Provider value={{ renderer, setRenderer }}>
        {children}
      </PixiRendererContext.Provider>
    );
  }

  function usePixiRenderer() {
    return useContext(PixiRendererContext);
  }

  return { PixiRendererProvider, usePixiRenderer };
}
```

Each game creates its typed instance:

```tsx
// games/web-game-ladyboy/src/context/pixiRenderer.ts
import { createPixiRendererContext } from '@wtfstudios/game-ui';
import { LadyboyGameRenderer } from '../lib/pixiRenderUtils';

export const { PixiRendererProvider, usePixiRenderer } =
  createPixiRendererContext<LadyboyGameRenderer>();
```

### GameHeader parameterization

```tsx
// libs/game-ui/src/components/GameHeader.tsx
interface GameHeaderProps {
  gameName: string;
  logo: string; // asset path
}

export function GameHeader({ gameName, logo }: GameHeaderProps) {
  // existing implementation with dynamic alt={`${gameName} Logo`}
}
```

### IntroVideo parameterization

Use the ladyboy version (has proper `play` event listener, cleanup of RAF and timeouts). Parameterize:

```tsx
interface IntroVideoProps {
  gameName: string;
  videoSrc: string;
  logoSrc: string;
  onComplete: () => void;
}
```

## New exports from `libs/game-ui/`

```ts
// Hooks
export { useMobileDetect } from './hooks/useMobileDetect';
export { usePageVisibility } from './hooks/usePageVisibility';

// Contexts
export { AssetProvider, useAssets } from './contexts/AssetContext';
export { createPixiRendererContext } from './contexts/PixiRendererContext';

// Providers
export { Providers } from './providers/Providers';

// Components
export { GameFooter } from './components/GameFooter';
export { GameHeader } from './components/GameHeader';
export { IntroVideo } from './components/IntroVideo';
```

## Migration per game

For both `web-game-royal-flush` and `web-game-ladyboy`:

1. Delete local copies of the 8 extracted files
2. Update all imports to use `@wtfstudios/game-ui`
3. Pass `gameName` prop to `GameHeader` and `IntroVideo`
4. Replace local PixiRendererContext with `createPixiRendererContext<SpecificRenderer>()`
5. Copy CSS module files to `libs/game-ui/` for components that have them (`GameHeader.module.css`, `GameFooter.module.css`, `IntroVideo.module.css`)

## What stays in each game

- Store (`useLadyboyStore.ts` / `useRoyalFlushStore.ts`)
- Constants and asset paths
- Game renderer, canvas component, round manager
- `AnimatedSprite.ts` (ladyboy only)
- All game-specific components and overlays

## Risk

Low. All files are verified identical or trivially parameterizable. Both games continue working — only import paths and a few props change.

## Future work (out of scope)

- Extract shared UI components (notification-area, settings-sidebar, loading-screen, game-controls, svg-icon)
- Extract common store slices (autoplay, bet management, round tracking)
