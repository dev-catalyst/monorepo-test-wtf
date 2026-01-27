'use client';

import { ReactNode, createContext, useContext, useMemo } from 'react';

import { defaultTheme } from './defaults/defaultTheme.js';
import { GameTheme } from './types.js';

interface ThemeContextValue {
  theme: GameTheme;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: defaultTheme,
});

interface ThemeProviderProps {
  theme?: GameTheme;
  children: ReactNode;
}

/**
 * Provides theme context to game components
 */
export function ThemeProvider({
  theme = defaultTheme,
  children,
}: ThemeProviderProps) {
  const value = useMemo(() => ({ theme }), [theme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

/**
 * Hook to access the current game theme
 */
export function useTheme(): GameTheme {
  const context = useContext(ThemeContext);
  return context.theme;
}
