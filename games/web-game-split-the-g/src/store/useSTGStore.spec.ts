import type { STGGameConfig } from '../lib/types';
import {
  selectActiveRound,
  selectCanPlaceBet,
  selectCompletedRounds,
  useSTGStore,
} from './useSTGStore';

const gameConfig: STGGameConfig = { level: 1, shakeIntensity: 0.5 };

const resetStore = () => useSTGStore.setState({ betAmount: 1, rounds: {} });

const getState = () => useSTGStore.getState();

beforeEach(() => {
  resetStore();
});

describe('useSTGStore — actions', () => {
  describe('setBetAmount', () => {
    it('updates betAmount', () => {
      getState().setBetAmount(25);
      expect(getState().betAmount).toBe(25);
    });
  });

  describe('addRound', () => {
    it('inserts a pending round with default fields', () => {
      getState().addRound('r1', 10);

      expect(getState().rounds.r1).toEqual({
        roundId: 'r1',
        betAmount: 10,
        status: 'pending',
        multiplier: 0,
        winAmount: 0,
        outcome: '',
        gameConfig: null,
      });
    });

    it('overwrites an existing round at the same id', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      getState().addRound('r1', 50);

      expect(getState().rounds.r1).toMatchObject({
        betAmount: 50,
        status: 'pending',
        multiplier: 0,
        outcome: '',
        gameConfig: null,
      });
    });
  });

  describe('startRound', () => {
    it('transitions pending → drinking and sets multiplier/outcome/gameConfig', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2.5, 'WIN', gameConfig);

      expect(getState().rounds.r1).toMatchObject({
        status: 'drinking',
        multiplier: 2.5,
        outcome: 'WIN',
        gameConfig,
      });
    });

    it('is a no-op when the round does not exist', () => {
      const before = getState().rounds;
      getState().startRound('missing', 2, 'WIN', gameConfig);
      expect(getState().rounds).toBe(before);
    });

    it('is a no-op when the round is already drinking', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      const snapshot = getState().rounds.r1;

      getState().startRound('r1', 99, 'LOSE', { level: 9, shakeIntensity: 9 });

      expect(getState().rounds.r1).toBe(snapshot);
    });

    it('is a no-op when the round is completed', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      getState().completeRound('r1');
      const snapshot = getState().rounds.r1;

      getState().startRound('r1', 99, 'LOSE', gameConfig);

      expect(getState().rounds.r1).toBe(snapshot);
    });
  });

  describe('completeRound', () => {
    it('transitions drinking → completed and computes winAmount', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2.5, 'WIN', gameConfig);
      getState().completeRound('r1');

      expect(getState().rounds.r1).toMatchObject({
        status: 'completed',
        winAmount: 25,
      });
    });

    it('is a no-op when the round does not exist', () => {
      const before = getState().rounds;
      getState().completeRound('missing');
      expect(getState().rounds).toBe(before);
    });

    it('is a no-op when the round is still pending', () => {
      getState().addRound('r1', 10);
      const snapshot = getState().rounds.r1;

      getState().completeRound('r1');

      expect(getState().rounds.r1).toBe(snapshot);
    });

    it('is a no-op when the round is already completed', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      getState().completeRound('r1');
      const snapshot = getState().rounds.r1;

      getState().completeRound('r1');

      expect(getState().rounds.r1).toBe(snapshot);
    });
  });

  describe('removeRound', () => {
    it('deletes the round at the given id', () => {
      getState().addRound('r1', 10);
      getState().removeRound('r1');

      expect(getState().rounds.r1).toBeUndefined();
    });

    it('leaves other rounds intact when id is missing', () => {
      getState().addRound('r1', 10);
      getState().addRound('r2', 20);

      getState().removeRound('missing');

      expect(Object.keys(getState().rounds).sort()).toEqual(['r1', 'r2']);
    });

    it('only removes the targeted round', () => {
      getState().addRound('r1', 10);
      getState().addRound('r2', 20);

      getState().removeRound('r1');

      expect(getState().rounds.r1).toBeUndefined();
      expect(getState().rounds.r2).toBeDefined();
    });
  });
});

describe('useSTGStore — selectors', () => {
  describe('selectActiveRound', () => {
    it('returns undefined when no round is drinking', () => {
      expect(selectActiveRound(getState())).toBeUndefined();

      getState().addRound('r1', 10);
      expect(selectActiveRound(getState())).toBeUndefined();
    });

    it('returns the drinking round', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);

      const active = selectActiveRound(getState());
      expect(active?.roundId).toBe('r1');
      expect(active?.status).toBe('drinking');
    });

    it('memoizes result while rounds reference is unchanged', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);

      const first = selectActiveRound(getState());
      getState().setBetAmount(99);
      const second = selectActiveRound(getState());

      expect(second).toBe(first);
    });

    it('recomputes when rounds reference changes', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      expect(selectActiveRound(getState())?.roundId).toBe('r1');

      getState().completeRound('r1');
      expect(selectActiveRound(getState())).toBeUndefined();
    });
  });

  describe('selectCompletedRounds', () => {
    it('returns an empty array when no round is completed', () => {
      expect(selectCompletedRounds(getState())).toEqual([]);

      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      expect(selectCompletedRounds(getState())).toEqual([]);
    });

    it('returns only completed rounds', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      getState().completeRound('r1');

      getState().addRound('r2', 20);
      getState().startRound('r2', 3, 'WIN', gameConfig);

      getState().addRound('r3', 30);
      getState().startRound('r3', 4, 'WIN', gameConfig);
      getState().completeRound('r3');

      const ids = selectCompletedRounds(getState())
        .map((r) => r.roundId)
        .sort();
      expect(ids).toEqual(['r1', 'r3']);
    });

    it('memoizes result while rounds reference is unchanged', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      getState().completeRound('r1');

      const first = selectCompletedRounds(getState());
      getState().setBetAmount(99);
      const second = selectCompletedRounds(getState());

      expect(second).toBe(first);
    });

    it('recomputes when rounds reference changes', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      getState().completeRound('r1');
      const first = selectCompletedRounds(getState());

      getState().addRound('r2', 20);
      const second = selectCompletedRounds(getState());

      expect(second).not.toBe(first);
      expect(second).toHaveLength(1);
    });
  });

  describe('selectCanPlaceBet', () => {
    it('returns true on empty state', () => {
      expect(selectCanPlaceBet(getState())).toBe(true);
    });

    it('returns false when a pending round exists', () => {
      getState().addRound('r1', 10);
      expect(selectCanPlaceBet(getState())).toBe(false);
    });

    it('returns false when a drinking round exists', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      expect(selectCanPlaceBet(getState())).toBe(false);
    });

    it('returns true when all rounds are completed', () => {
      getState().addRound('r1', 10);
      getState().startRound('r1', 2, 'WIN', gameConfig);
      getState().completeRound('r1');

      getState().addRound('r2', 20);
      getState().startRound('r2', 3, 'WIN', gameConfig);
      getState().completeRound('r2');

      expect(selectCanPlaceBet(getState())).toBe(true);
    });
  });
});
