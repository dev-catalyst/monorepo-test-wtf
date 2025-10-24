'use client';

const SHOW_TINY_BET = 'show_tiny_bet';
const IS_INFINITE_WTC_RACE = 'is_infinite_wtc_race';

export const isInfiniteWtcRace = process.env.NEXT_PUBLIC_IS_INFINITE_WTC_RACE;

export const gamePrefsStorage = {
  setShowTinyBet: (bool: boolean) => {
    localStorage.setItem(SHOW_TINY_BET, bool.toString());
  },
  getShowTinyBet: () => {
    if (globalThis.window === undefined) return false;

    const showTinyBet = localStorage.getItem(SHOW_TINY_BET);
    if (showTinyBet !== null) return showTinyBet === 'true';

    return process.env.SHOW_TINY_BET === 'true';
  },
  isShowTinyBetSet: () => {
    if (globalThis.window === undefined) return false;

    return localStorage.getItem(SHOW_TINY_BET) !== null;
  },
  removeShowTinyBet: () => {
    localStorage.removeItem(SHOW_TINY_BET);
  },
  setIsInfiniteWtcRace: (bool: boolean) => {
    localStorage.setItem(IS_INFINITE_WTC_RACE, bool.toString());
  },
  getIsInfiniteWtcRace: () => {
    if (globalThis.window === undefined) return false;

    const lsIsInfiniteWtcRace = localStorage.getItem(IS_INFINITE_WTC_RACE);
    if (lsIsInfiniteWtcRace !== null) return lsIsInfiniteWtcRace === 'true';

    return isInfiniteWtcRace === 'true';
  },
  isInfiniteWtcRaceSet: () => {
    return localStorage.getItem(IS_INFINITE_WTC_RACE) !== null;
  },
  removeIsInfiniteWtcRace: () => {
    localStorage.removeItem(IS_INFINITE_WTC_RACE);
  },
};
