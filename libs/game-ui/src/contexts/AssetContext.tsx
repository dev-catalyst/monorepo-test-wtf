'use client';

import { ReactNode, createContext, useContext } from 'react';

export function createAssetContext<T>() {
  const AssetContext = createContext<T | null>(null);

  function AssetProvider({
    assets,
    children,
  }: {
    assets: T;
    children: ReactNode;
  }) {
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
