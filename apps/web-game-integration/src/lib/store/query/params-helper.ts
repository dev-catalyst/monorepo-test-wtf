import { GameID, isLiveLeague, isMiniGame } from '@/lib/types/game-type';

const truthy = new Set(['1', 'true', 't', 'yes', 'y', 'on']);
const falsy = new Set(['0', 'false', 'f', 'no', 'n', 'off']);

export function strGetParam(
  params: URLSearchParams,
  key: string,
  defaultValue = '',
): string {
  const raw = params.get(key);
  if (raw == null) return defaultValue;

  const v = raw.trim();

  return v;
}

export function boolGetParam(
  params: URLSearchParams,
  key: string,
  defaultValue: boolean,
): boolean {
  const raw = params.get(key);
  if (raw == null) return defaultValue; // not passed -> default
  const v = raw.trim().toLowerCase();
  if (v === '') return true; // treat bare ?flag as true
  if (truthy.has(v)) return true;
  if (falsy.has(v)) return false;
  return defaultValue; // unrecognized -> default
}

function getPrimitiveString(val: unknown): string | undefined {
  if (val == null) return undefined;
  // Only allow true primitives, not boxed objects
  const type = typeof val;
  if (
    (type === 'string' &&
      Object.prototype.toString.call(val) === '[object String]') ||
    (type === 'number' &&
      Object.prototype.toString.call(val) === '[object Number]') ||
    (type === 'boolean' &&
      Object.prototype.toString.call(val) === '[object Boolean]') ||
    type === 'symbol' ||
    type === 'bigint'
  ) {
    return String(val);
  }
  return undefined;
}

export function strParseParam(params: unknown, defaultValue = ''): string {
  const v = getPrimitiveString(params);
  return v ?? defaultValue;
}

export function boolParseParam(params: unknown, defaultValue = false): boolean {
  if (typeof params === 'boolean') return params;
  const v = getPrimitiveString(params);
  if (v === undefined) return defaultValue;
  const norm = v.trim().toLowerCase();
  if (norm === '') return true; // treat bare flag (?flag) as true
  if (truthy.has(norm)) return true;
  if (falsy.has(norm)) return false;
  return defaultValue;
}

export function isValidParams(params: string | null | undefined = '') {
  return params !== null && params !== undefined && params.trim() !== '';
}

function isValidForLaunch(
  merchantId: string,
  sessionId: string,
  playerId: string,
) {
  return (
    isValidParams(merchantId) &&
    isValidParams(sessionId) &&
    isValidParams(playerId)
  );
}

export function isValidForGameLaunch(
  merchantId: string,
  sessionId: string,
  playerId: string,
  gameId: GameID,
) {
  return (
    isValidForLaunch(merchantId, sessionId, playerId) && isMiniGame(gameId)
  );
}

export function isValidForLeagueLaunch(
  merchantId: string,
  sessionId: string,
  playerId: string,
  gameId: GameID,
) {
  return (
    isValidForLaunch(merchantId, sessionId, playerId) && isLiveLeague(gameId)
  );
}
