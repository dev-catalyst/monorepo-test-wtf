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
