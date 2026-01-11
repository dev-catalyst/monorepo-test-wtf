/// TO DO : change to string enum when all games use string IDs
/// Game IDs must be in sync with the Service Game Management game schema initial data
/// Source: https://www.uuidgenerator.net/version7 (to generate a ramdom UUIDv7)
export enum GameID {
  None = '0',
  // PredMarket = '3',
  // HamsterRace = '5',
  // MemecoinMassacre = '6',
  // BeyBlades = '7',
  // MarbleRace = '8',
  // TreadmillRace = '9',
  LIVE = '019a5867-fb58-7b6f-b0b1-a14718db3085',
  WTC = '0199044e-f4b4-7732-96c5-e7ecb6fa011b',
  STG = '019a2caf-1111-7e5f-9180-3b011ffa2678',
  VTS = '019a35f9-02cd-77a5-a8a5-99b8b56e79f5',
}

export const leaguesWidgetUrl =
  process.env.NEXT_PUBLIC_LEAGUES_WIDGET_URL || '';

export function getGameUrl(gameId: GameID | null): string {
  switch (gameId) {
    case GameID.WTC:
      return process.env.NEXT_PUBLIC_WTC_GAME_URL || '';
    case GameID.STG:
      return process.env.NEXT_PUBLIC_STG_GAME_URL || '';
    case GameID.VTS:
      return process.env.NEXT_PUBLIC_VTS_GAME_URL || '';
    default:
      return '';
  }
}

export function getGameIdBySlug(slug: string | null): GameID {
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

export function isMiniGame(gameId: GameID | null): boolean {
  switch (gameId) {
    case GameID.WTC:
    case GameID.STG:
    case GameID.VTS:
      return true;
    default:
      return false;
  }
}

export function isLiveLeague(gameId: GameID | null): boolean {
  return gameId === GameID.LIVE;
}

export function getBrowserPermissions(gameId: GameID): string {
  // Explicitly delegate target permissions to the iframe's src origin.
  // This improves reliability in embedded/nested iframe scenarios.
  switch (gameId) {
    case GameID.WTC:
      return "microphone 'src'; camera 'src';";
    case GameID.STG:
      return "accelerometer 'src'; gyroscope 'src';";
    default:
      return '';
  }
}
