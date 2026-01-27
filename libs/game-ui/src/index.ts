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

// Components
export {
  GameWrapper,
  type GameWrapperProps,
  type GameContentProps,
} from './components/index.js';
export {
  MultiRoundLayout,
  RoundCard,
  LAYOUT_PRESETS,
  type LayoutConfig,
  type RoundSlot,
} from './components/index.js';
export {
  LoadingView,
  ReadyView,
  PlayingView,
  AwaitingResultsView,
  ResultsView,
  type PlayingViewProps,
} from './components/index.js';

// Hooks
export { useInitializeGameStore, type InitialGameData } from './hooks/index.js';

// Theme
export { ThemeProvider, useTheme, defaultTheme } from './theme/index.js';
export type { GameTheme } from './theme/index.js';
