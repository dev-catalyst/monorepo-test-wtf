/* eslint-disable @typescript-eslint/no-explicit-any */

export type IframeMessage = {
  type: string;
  payload?: unknown;
};

export function makeMessageGuard(allowedTypes: readonly string[]) {
  const set = new Set(allowedTypes);

  return function isValidMessage(x: any): x is IframeMessage {
    return (
      x != null &&
      typeof x === 'object' &&
      typeof x.type === 'string' &&
      typeof x.version === 'number' &&
      set.has(x.type)
    );
  };
}

export function buildMessage<T = unknown>(
  type: string,
  payload?: T,
): IframeMessage {
  return { type, payload };
}

export const IframeCommands = {
  // WTC app -> Parent window
  REQ_GAME_TYPE: 'REQ_GAME_TYPE', // Request the game type from the parent  [ API call = no ]
  REQ_GAME_JACKPOT: 'REQ_GAME_JACKPOT', // Request the current jackpot value from the parent [ API call = yes ]
  SELECT_ANIMAL: 'SELECT_ANIMAL', // Send the selected animal to the parent  [ API call = yes ]
  GAME_START: 'GAME_START', // Notify the parent that the game has started  [ API call = yes ]
  GAME_AMOUNT: 'GAME_AMOUNT', // Send the selected game amount to the parent  [ API call = no ]
  GAME_RESULT: 'GAME_RESULT', // Send the game result to the parent  [ API call = yes ]
  // Parent window -> WTC app
  RESET_GAME: 'RESET_GAME', // Request the game to reset, [ payload=none ]
  GAME_PRIZE: 'GAME_PRIZE', // Send prize data to the game, [ payload=GamePrize ]
  GAME_TYPE: 'GAME_TYPE', // Send the game type to the game, [ payload=boolean (cashPlay=true) ]
  GAME_JACKPOT: 'GAME_JACKPOT', // Send the jackpot value to the game, [ payload=number ]
  GAME_EVENT: 'GAME_EVENT', // Send general game data, [ payload=GameData ]
  INFINITE_WTC_RACE: 'INFINITE_WTC_RACE', // Set test mode flag in the game, [ payload=none ]
} as const;

export type IframeCommand =
  (typeof IframeCommands)[keyof typeof IframeCommands];
