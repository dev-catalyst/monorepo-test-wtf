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
