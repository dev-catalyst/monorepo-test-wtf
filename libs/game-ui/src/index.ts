// Store
export {
  useGameStore,
  type GameState,
  type InitializeData,
} from './store/index.js';
export {
  RoundViewState,
  mapStatusToViewState,
  type GameRoundState,
} from './store/index.js';

// Hooks
export { useInitializeGameStore, type InitialGameData } from './hooks/index.js';

// Theme
export { ThemeProvider, useTheme, defaultTheme } from './theme/index.js';
export type { GameTheme } from './theme/index.js';

// Providers
export { GameProvider, useGameClient } from './providers/index.js';
export type { GameProviderProps } from './providers/index.js';

// Hooks (shared)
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
export { SVGIcon } from './components/svg-icon/index.js';
export type { IconType } from './components/svg-icon/index.js';
export { HowToPlay, howToPlayStyles } from './components/how-to-play/index.js';
export { SettingsSidebar } from './components/settings-sidebar/index.js';
export { LoadingScreen } from './components/loading-screen/index.js';
export type {
  LoadingScreenProps,
  InfoCardData,
} from './components/loading-screen/index.js';
export { GameStats } from './components/game-stats/index.js';
export type { GameStatsProps } from './components/game-stats/index.js';
export { RiskSelector } from './components/risk-selector/index.js';
export type { RiskSelectorProps } from './components/risk-selector/index.js';
