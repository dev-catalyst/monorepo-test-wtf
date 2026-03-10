'use client';

import { ReactNode } from 'react';

import { ThemeProvider, defaultTheme } from '@wtfstudios/game-ui';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return <ThemeProvider theme={defaultTheme}>{children}</ThemeProvider>;
}
