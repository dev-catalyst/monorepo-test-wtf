'use client';

import { ReactNode, createContext, useContext, useState } from 'react';

import * as PIXI from 'pixi.js';

interface PixiRendererState {
  app: PIXI.Application;
  itemsContainer: PIXI.Container;
  particlesContainer: PIXI.Container;
  particleTexture: PIXI.Texture | null;
}

const PixiRendererContext = createContext<PixiRendererState | null>(null);
const PixiRendererSetterContext = createContext<
  ((r: PixiRendererState | null) => void) | null
>(null);

export function PixiRendererProvider({ children }: { children: ReactNode }) {
  const [renderer, setRenderer] = useState<PixiRendererState | null>(null);

  return (
    <PixiRendererSetterContext.Provider value={setRenderer}>
      <PixiRendererContext.Provider value={renderer}>
        {children}
      </PixiRendererContext.Provider>
    </PixiRendererSetterContext.Provider>
  );
}

// Used by FallingObject — reads the renderer
export function usePixiRenderer() {
  return useContext(PixiRendererContext);
}

// Used by FlushCanvas — writes the renderer once app is ready
export function useSetPixiRenderer() {
  const setter = useContext(PixiRendererSetterContext);
  if (!setter)
    throw new Error('useSetPixiRenderer must be inside PixiRendererProvider');
  return setter;
}
