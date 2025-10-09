import { RootState } from '../store';
import { GameStatus } from './miniGameSlice';

export const selectGame = (s: RootState) => s.miniGame;
export const selectGameStatus = (s: RootState) => s.miniGame.status;
export const selectRoundId = (s: RootState) => s.miniGame.roundId;
export const selectCashPlay = (s: RootState) => s.miniGame.cashPlay;
export const selectJackpotBalance = (s: RootState) => s.miniGame.jackpotBalance;
export const selectIsLoading = (s: RootState) =>
  s.miniGame.status === GameStatus.AWAITING_RESULTS;
