import {
  selectActiveWTCRounds,
  selectCompletedWTCRounds,
  selectCurrentRace,
  selectPendingWTCRounds,
  useWtcStore,
} from './useWtcStore';

beforeEach(() => {
  useWtcStore.setState({
    balance: 0,
    betAmount: 1,
    selectedAnimal: null,
    mlConfidence: 0,
    botPositions: [],
    rounds: {},
  });
});

/* ================================
   Setters
================================ */

describe('setBalance', () => {
  it('updates balance', () => {
    useWtcStore.getState().setBalance(500);
    expect(useWtcStore.getState().balance).toBe(500);
  });
});

describe('setBetAmount', () => {
  it('updates betAmount', () => {
    useWtcStore.getState().setBetAmount(10);
    expect(useWtcStore.getState().betAmount).toBe(10);
  });
});

describe('setSelectedAnimal', () => {
  it('updates selectedAnimal', () => {
    useWtcStore.getState().setSelectedAnimal('chicken');
    expect(useWtcStore.getState().selectedAnimal).toBe('chicken');
  });

  it('accepts null', () => {
    useWtcStore.getState().setSelectedAnimal('duck');
    useWtcStore.getState().setSelectedAnimal(null);
    expect(useWtcStore.getState().selectedAnimal).toBeNull();
  });
});

describe('setMlConfidence', () => {
  it('updates mlConfidence', () => {
    useWtcStore.getState().setMlConfidence(0.87);
    expect(useWtcStore.getState().mlConfidence).toBe(0.87);
  });
});

describe('setBotPositions', () => {
  it('updates botPositions', () => {
    const positions = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
    useWtcStore.getState().setBotPositions(positions);
    expect(useWtcStore.getState().botPositions).toEqual(positions);
  });
});

/* ================================
   addRound
================================ */

describe('addRound', () => {
  it('creates a round with status pending', () => {
    useWtcStore.getState().addRound('round-1', 5);
    const round = useWtcStore.getState().rounds['round-1'];

    expect(round).toBeDefined();
    expect(round.status).toBe('pending');
    expect(round.betAmount).toBe(5);
    expect(round.multiplier).toBe(0);
    expect(round.winAmount).toBe(0);
    expect(round.positions).toEqual([]);
  });

  it('copies selectedAnimal from store state at call time', () => {
    useWtcStore.getState().setSelectedAnimal('horse');
    useWtcStore.getState().addRound('round-1', 5);

    expect(useWtcStore.getState().rounds['round-1'].selectedAnimal).toBe(
      'horse',
    );
  });

  it('two addRound calls coexist in rounds', () => {
    useWtcStore.getState().addRound('round-1', 5);
    useWtcStore.getState().addRound('round-2', 10);
    const rounds = useWtcStore.getState().rounds;

    expect(Object.keys(rounds)).toHaveLength(2);
    expect(rounds['round-1'].betAmount).toBe(5);
    expect(rounds['round-2'].betAmount).toBe(10);
  });
});

/* ================================
   startWarmup
================================ */

describe('startWarmup', () => {
  it('transitions pending → warmup', () => {
    useWtcStore.getState().addRound('round-1', 5);
    useWtcStore.getState().startWarmup('round-1');

    expect(useWtcStore.getState().rounds['round-1'].status).toBe('warmup');
  });

  it('is a no-op if status is not pending', () => {
    useWtcStore.getState().addRound('round-1', 5);
    useWtcStore.getState().startWarmup('round-1'); // → warmup
    useWtcStore.getState().startWarmup('round-1'); // should not change

    expect(useWtcStore.getState().rounds['round-1'].status).toBe('warmup');
  });
});

/* ================================
   startRace
================================ */

describe('startRace', () => {
  it('transitions warmup → racing', () => {
    useWtcStore.getState().addRound('round-1', 5);
    useWtcStore.getState().startWarmup('round-1');
    useWtcStore.getState().startRace('round-1');

    expect(useWtcStore.getState().rounds['round-1'].status).toBe('racing');
  });

  it('is a no-op if status is not warmup', () => {
    useWtcStore.getState().addRound('round-1', 5);
    useWtcStore.getState().startRace('round-1'); // still pending, should no-op

    expect(useWtcStore.getState().rounds['round-1'].status).toBe('pending');
  });
});

/* ================================
   completeRound
================================ */

describe('completeRound', () => {
  it('sets status completed with multiplier and winAmount', () => {
    useWtcStore.getState().addRound('round-1', 5);
    useWtcStore.getState().startWarmup('round-1');
    useWtcStore.getState().startRace('round-1');
    useWtcStore.getState().completeRound('round-1', 2.5, 12.5);

    const round = useWtcStore.getState().rounds['round-1'];
    expect(round.status).toBe('completed');
    expect(round.multiplier).toBe(2.5);
    expect(round.winAmount).toBe(12.5);
  });

  it('is a no-op if already completed', () => {
    useWtcStore.getState().addRound('round-1', 5);
    useWtcStore.getState().startWarmup('round-1');
    useWtcStore.getState().startRace('round-1');
    useWtcStore.getState().completeRound('round-1', 2.5, 12.5);
    useWtcStore.getState().completeRound('round-1', 99, 999); // should not overwrite

    const round = useWtcStore.getState().rounds['round-1'];
    expect(round.multiplier).toBe(2.5);
    expect(round.winAmount).toBe(12.5);
  });
});

/* ================================
   removeRound
================================ */

describe('removeRound', () => {
  it('deletes the round from rounds', () => {
    useWtcStore.getState().addRound('round-1', 5);
    useWtcStore.getState().removeRound('round-1');

    expect(useWtcStore.getState().rounds['round-1']).toBeUndefined();
    expect(Object.keys(useWtcStore.getState().rounds)).toHaveLength(0);
  });
});

/* ================================
   Selectors
================================ */

describe('selectPendingWTCRounds', () => {
  it('returns only pending rounds', () => {
    useWtcStore.getState().addRound('r1', 5);
    useWtcStore.getState().addRound('r2', 5);
    useWtcStore.getState().startWarmup('r2');

    const pending = selectPendingWTCRounds(useWtcStore.getState());
    expect(pending).toHaveLength(1);
    expect(pending[0].roundId).toBe('r1');
  });
});

describe('selectActiveWTCRounds', () => {
  it('returns warmup and racing rounds, excludes pending and completed', () => {
    useWtcStore.getState().addRound('r1', 5); // pending
    useWtcStore.getState().addRound('r2', 5);
    useWtcStore.getState().startWarmup('r2'); // warmup
    useWtcStore.getState().addRound('r3', 5);
    useWtcStore.getState().startWarmup('r3');
    useWtcStore.getState().startRace('r3'); // racing
    useWtcStore.getState().addRound('r4', 5);
    useWtcStore.getState().startWarmup('r4');
    useWtcStore.getState().startRace('r4');
    useWtcStore.getState().completeRound('r4', 1, 5); // completed

    const active = selectActiveWTCRounds(useWtcStore.getState());
    expect(active).toHaveLength(2);
    expect(active.map((r) => r.roundId).sort()).toEqual(['r2', 'r3']);
  });
});

describe('selectCompletedWTCRounds', () => {
  it('returns only completed rounds', () => {
    useWtcStore.getState().addRound('r1', 5);
    useWtcStore.getState().addRound('r2', 5);
    useWtcStore.getState().startWarmup('r2');
    useWtcStore.getState().startRace('r2');
    useWtcStore.getState().completeRound('r2', 3, 15);

    const completed = selectCompletedWTCRounds(useWtcStore.getState());
    expect(completed).toHaveLength(1);
    expect(completed[0].roundId).toBe('r2');
    expect(completed[0].winAmount).toBe(15);
  });
});

describe('selectCurrentRace', () => {
  it('returns the first warmup or racing round', () => {
    useWtcStore.getState().addRound('r1', 5);
    useWtcStore.getState().startWarmup('r1');

    const current = selectCurrentRace(useWtcStore.getState());
    expect(current).not.toBeNull();
    expect(current?.roundId).toBe('r1');
  });

  it('returns null when no active round exists', () => {
    useWtcStore.getState().addRound('r1', 5); // pending only

    expect(selectCurrentRace(useWtcStore.getState())).toBeNull();
  });
});

describe('selector memoization', () => {
  it('returns the same array reference when rounds has not changed', () => {
    useWtcStore.getState().addRound('r1', 5);
    const state = useWtcStore.getState();

    const first = selectPendingWTCRounds(state);
    const second = selectPendingWTCRounds(state);

    expect(first).toBe(second);
  });

  it('returns a new array reference when rounds changes', () => {
    useWtcStore.getState().addRound('r1', 5);
    const first = selectPendingWTCRounds(useWtcStore.getState());

    useWtcStore.getState().addRound('r2', 10);
    const second = selectPendingWTCRounds(useWtcStore.getState());

    expect(first).not.toBe(second);
    expect(second).toHaveLength(2);
  });
});
