'use client';

import { ReactNode, createContext, useContext } from 'react';

import { GameAssets } from '../lib/assetLoader';

const AssetContext = createContext<GameAssets | null>(null);

interface AssetProviderProps {
  assets: GameAssets;
  children: ReactNode;
}

export function AssetProvider({ assets, children }: AssetProviderProps) {
  return (
    <AssetContext.Provider value={assets}>{children}</AssetContext.Provider>
  );
}

export function useAssets(): GameAssets {
  const context = useContext(AssetContext);
  if (!context) {
    throw new Error('useAssets must be used within an AssetProvider');
  }
  return context;
}
