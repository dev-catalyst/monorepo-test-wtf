import { PayloadAction, createSlice } from '@reduxjs/toolkit';

export enum GameStatus {
  IDLE = 'IDLE',
  AWAITING_START = 'AWAITING_START',
  IN_PROGRESS = 'IN_PROGRESS',
  AWAITING_RESULTS = 'AWAITING_RESULTS',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export type MiniGameState = {
  status: GameStatus;
  partnerOrigin: string | null; // origin of the mini-game's domain to accept/post messages
  wagerType: string | null;
  roundId: string | null;
  roundResult: string | null;
  transactionId: string | null;
  cashPlay: boolean;
  lastError?: string | null;
  jackpotBalance: number;
};

export const initialMiniGameState: MiniGameState = {
  status: GameStatus.IDLE,
  partnerOrigin: null,
  wagerType: null,
  roundId: null,
  roundResult: null,
  transactionId: null,
  cashPlay: true,
  lastError: null,
  jackpotBalance: 0,
};

const miniGameStateSlice = createSlice({
  name: 'mini-game',
  initialState: initialMiniGameState,
  reducers: {
    setPartnerOrigin(state, a: PayloadAction<string>) {
      state.partnerOrigin = a.payload;
    },
    receivedStart(
      state,
      a: PayloadAction<{ wagerType: string; roundId: string }>,
    ) {
      state.lastError = null;
      state.wagerType = a.payload.wagerType;
      state.roundId = a.payload.roundId;
      state.status = GameStatus.AWAITING_START;
    },
    confirmedStart(state, a: PayloadAction) {
      state.status = GameStatus.IN_PROGRESS;
    },
    receivedResults(state, a: PayloadAction<{ roundResult: string }>) {
      state.roundResult = a.payload.roundResult;
      state.status = GameStatus.AWAITING_RESULTS;
    },
    confirmedResults(state, a: PayloadAction<{ transactionId: string }>) {
      state.transactionId = a.payload.transactionId;
      state.status = GameStatus.COMPLETED;
    },
    setGameError(state, a: PayloadAction<string>) {
      state.lastError = a.payload;
      state.status = GameStatus.ERROR;
    },
    resetGame() {
      return initialMiniGameState;
    },
  },
});

export const {
  setPartnerOrigin,
  receivedStart,
  confirmedStart,
  receivedResults,
  confirmedResults,
  setGameError,
  resetGame,
} = miniGameStateSlice.actions;

export default miniGameStateSlice.reducer;
