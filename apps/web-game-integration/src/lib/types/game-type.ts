import { normalizeOrigin } from '../utils/dom-utils';

export const gamesMap: { [key: string]: number } = {
  'pred-market': 3,
  'hamster-race': 5,
  'memecoin-massacre': 6,
  'bey-blades': 7,
  'marble-race': 8,
  'treadmill-race': 9,
  'what-the-cluck': 10,
  'split-the-g': 11,
  'vroom-to-survive': 12, // TO DO
};

export enum GameID {
  None = 0,
  PredMarket = 3,
  HamsterRace = 5,
  MemecoinMassacre = 6,
  BeyBlades = 7,
  MarbleRace = 8,
  TreadmillRace = 9,
  WTC = 10,
  STG = 11,
  VTS = 12, // TO DO
}

export const leaguesWidgetUrl = process.env.NEXT_PUBLIC_LEAGUES_WIDGET_URL;

export const allowedIframeOrigins = new Set([
  normalizeOrigin(process.env.NEXT_PUBLIC_WTC_GAME_URL),
  normalizeOrigin(process.env.NEXT_PUBLIC_STG_GAME_URL),
  normalizeOrigin(process.env.NEXT_PUBLIC_VTS_GAME_URL),
  normalizeOrigin(process.env.NEXT_PUBLIC_LEAGUES_WIDGET_URL),
]);

export function getGameUrl(gameId: GameID): string {
  switch (gameId) {
    case GameID.WTC:
      return process.env.NEXT_PUBLIC_WTC_GAME_URL;
    case GameID.STG:
      return process.env.NEXT_PUBLIC_STG_GAME_URL;
    case GameID.VTS:
      return process.env.NEXT_PUBLIC_VTS_GAME_URL;
    default:
      return '';
  }
}

export function getGameIdBySlug(slug: string): GameID {
  switch (slug) {
    case 'what-the-cluck':
      return GameID.WTC;
    case 'split-the-g':
      return GameID.STG;
    case 'vroom-to-survive':
      return GameID.VTS;
    default:
      return GameID.None;
  }
}

export function isMiniGame(gameId: GameID): boolean {
  switch (gameId) {
    case GameID.WTC:
    case GameID.STG:
    case GameID.VTS:
      return true;
    default:
      return false;
  }
}

export function getBrowserPermissions(gameId: GameID): string {
  switch (gameId) {
    case GameID.WTC:
      return 'microphone; camera;';
    case GameID.STG:
      return 'accelerometer; gyroscope;';
    default:
      return '';
  }
}
