import { GameTheme } from '../types.js';

/**
 * Default theme for game UI
 */
export const defaultTheme: GameTheme = {
  name: 'default',

  colors: {
    primary: '#3B82F6', // Blue
    secondary: '#6366F1', // Indigo
    accent: '#8B5CF6', // Purple
    background: '#0F172A', // Slate 900
    surface: '#1E293B', // Slate 800
    text: '#F8FAFC', // Slate 50
    textMuted: '#94A3B8', // Slate 400
    win: '#10B981', // Emerald 500
    loss: '#EF4444', // Red 500
    multiplier: '#FBBF24', // Amber 400
  },

  fonts: {
    heading: '"Inter", system-ui, sans-serif',
    body: '"Inter", system-ui, sans-serif',
    mono: '"JetBrains Mono", "Fira Code", monospace',
  },

  assets: {
    logo: '/logo.png',
  },
};
