import { BadRequestException } from '@nestjs/common';

import { GameID } from '../../../game-difficulty/domain/enums/game-id.enum';
import { GameRound } from '../../domain/entities/game-round.entity';
import { PlaceBetCommand } from './place-bet.command';

// Mock the @wtfstudios/rng module
jest.mock('@wtfstudios/rng', () => ({
  createSeedPair: jest.fn(() => ({
    serverSeed: 'mock-server-seed',
    serverSeedHash: 'mock-server-seed-hash',
    clientSeed: 'mock-client-seed',
  })),
  generateRandomNumber: jest.fn(() => 0.5),
  generateRandomNumbers: jest.fn(() => [0.1, 0.5, 0.9]),
  computeCombinedHash: jest.fn(() => 'mock-combined-hash'),
}));

describe('PlaceBetCommand', () => {
  let command: PlaceBetCommand;
  let mockAggregatorService: { call: jest.Mock };
  let mockWtcDifficultyService: { calculateDifficulty: jest.Mock };
  let mockStgDifficultyService: { calculateDifficulty: jest.Mock };
  let mockDbContext: {
    gameRoundRepository: {
      getActive: jest.Mock;
      create: jest.Mock;
      getLastGameResult: jest.Mock;
    };
    prizePoolRepository: {
      findByMerchantAndGame: jest.Mock;
      incrementPool: jest.Mock;
    };
    jackpotPoolRepository: { incrementPool: jest.Mock };
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
  };
  let mockEventDispatcher: { dispatchEvents: jest.Mock };
  let mockConfigService: { get: jest.Mock };

  const baseInput = {
    merchantId: 'merchant-1',
    gameId: GameID.WTC,
    sessionId: 'session-1',
    playerId: 'player-1',
    payload: { betAmount: 100, betType: 'standard' },
  };

  beforeEach(() => {
    mockAggregatorService = { call: jest.fn() };
    mockWtcDifficultyService = { calculateDifficulty: jest.fn() };
    mockStgDifficultyService = { calculateDifficulty: jest.fn() };
    mockEventDispatcher = { dispatchEvents: jest.fn() };

    mockDbContext = {
      gameRoundRepository: {
        getActive: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        getLastGameResult: jest.fn().mockResolvedValue(null),
      },
      prizePoolRepository: {
        findByMerchantAndGame: jest.fn().mockResolvedValue({ balance: 5000 }),
        incrementPool: jest.fn().mockResolvedValue(10),
      },
      jackpotPoolRepository: {
        incrementPool: jest.fn().mockResolvedValue(5),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    mockConfigService = {
      get: jest.fn((key: string) => {
        const config: Record<string, string> = {
          USE_LEGACY_RNG: 'false',
        };
        return config[key];
      }),
    };

    command = new PlaceBetCommand(
      mockAggregatorService as any,
      mockWtcDifficultyService as any,
      mockStgDifficultyService as any,
      mockConfigService as any,
    );

    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = mockEventDispatcher;
    (command as any)._input = baseInput;

    mockWtcDifficultyService.calculateDifficulty.mockReturnValue({
      finishPosition: 1,
    });
    mockAggregatorService.call.mockResolvedValue({ status: 'success' });
    mockDbContext.gameRoundRepository.create.mockImplementation(
      async (round: GameRound) =>
        new GameRound({
          gameRoundId: round.gameRoundId,
          gameId: round.gameId,
          merchantId: round.merchantId,
          sessionId: round.sessionId,
          playerId: round.playerId,
          betAmount: round.betAmount,
          gameDifficulty: round.gameDifficulty,
          seedId: round.seedId,
          serverSeed: round.serverSeed,
          serverSeedHash: round.serverSeedHash,
          clientSeed: round.clientSeed,
          nonce: round.nonce,
          resultHash: round.resultHash,
        }),
    );
  });

  it('should place a new bet with RNG seed data', async () => {
    const result = await (command as any).implementation();

    expect(result.roundId).toBeDefined();
    expect(result.amount).toBe(100);
    expect(result.gameDifficulty).toEqual({ finishPosition: 1 });

    // Verify seed data was passed to create
    const createCall =
      mockDbContext.gameRoundRepository.create.mock.calls[0][0];
    expect(createCall.seedId).toBeDefined();
    expect(createCall.serverSeed).toBe('mock-server-seed');
    expect(createCall.serverSeedHash).toBe('mock-server-seed-hash');
    expect(createCall.clientSeed).toBe('mock-client-seed');
    expect(createCall.nonce).toBe(1);
    expect(createCall.resultHash).toBe('mock-combined-hash');
  });

  it('should return existing round when active round exists', async () => {
    const existingRound = new GameRound({
      gameRoundId: 'existing-round',
      gameId: GameID.WTC,
      merchantId: 'merchant-1',
      sessionId: 'session-1',
      playerId: 'player-1',
      betAmount: 100,
      gameDifficulty: { finishPosition: 2 },
    });
    mockDbContext.gameRoundRepository.getActive.mockResolvedValue(
      existingRound,
    );

    const result = await (command as any).implementation();

    expect(result.roundId).toBe('existing-round');
    expect(result.amount).toBe(100);
    expect(mockDbContext.gameRoundRepository.create).not.toHaveBeenCalled();
    expect(mockAggregatorService.call).not.toHaveBeenCalled();
  });

  it('should throw ValidationException when betAmount is zero', async () => {
    (command as any)._input = {
      ...baseInput,
      payload: { betAmount: 0, betType: 'standard' },
    };

    await expect((command as any).implementation()).rejects.toThrow();
  });

  it('should throw when prize pool not found', async () => {
    mockDbContext.prizePoolRepository.findByMerchantAndGame.mockResolvedValue(
      null,
    );

    await expect((command as any).implementation()).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should throw for unsupported game type', async () => {
    (command as any)._input = {
      ...baseInput,
      gameId: 'unsupported-game',
    };

    await expect((command as any).implementation()).rejects.toThrow(
      'Unsupported Game Type',
    );
  });

  it('should throw when aggregator call fails', async () => {
    mockAggregatorService.call.mockResolvedValue({ status: 'failed' });

    await expect((command as any).implementation()).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should use STG difficulty service for STG game', async () => {
    (command as any)._input = { ...baseInput, gameId: GameID.STG };
    mockStgDifficultyService.calculateDifficulty.mockReturnValue({
      outcome: '93%',
      multiplier: 2,
      difficulty: { shakeIntensity: 0.2, level: 3 },
    });

    const result = await (command as any).implementation();

    expect(mockStgDifficultyService.calculateDifficulty).toHaveBeenCalledWith(
      0.5, // mock generateRandomNumber return value
    );
    expect(result.gameDifficulty).toEqual({ shakeIntensity: 0.2, level: 3 });
  });

  it('should store predeterminedOutcome in resultMeta for STG', async () => {
    (command as any)._input = { ...baseInput, gameId: GameID.STG };
    mockStgDifficultyService.calculateDifficulty.mockReturnValue({
      outcome: '95%',
      multiplier: 2.5,
      difficulty: { shakeIntensity: 0.1, level: 2 },
    });

    await (command as any).implementation();

    const createCall =
      mockDbContext.gameRoundRepository.create.mock.calls[0][0];
    expect(createCall.resultMeta).toEqual({
      predeterminedOutcome: {
        outcome: '95%',
        multiplier: 2.5,
      },
    });
  });

  it('should not call getLastGameResult for STG game', async () => {
    (command as any)._input = { ...baseInput, gameId: GameID.STG };
    mockStgDifficultyService.calculateDifficulty.mockReturnValue({
      outcome: '93%',
      multiplier: 2,
      difficulty: { shakeIntensity: 0.2, level: 3 },
    });

    await (command as any).implementation();

    expect(
      mockDbContext.gameRoundRepository.getLastGameResult,
    ).not.toHaveBeenCalled();
  });

  it('should call getLastGameResult for WTC game', async () => {
    await (command as any).implementation();

    expect(
      mockDbContext.gameRoundRepository.getLastGameResult,
    ).toHaveBeenCalledWith('merchant-1', GameID.WTC, 'player-1');
  });

  it('should pass random numbers to difficulty service', async () => {
    await (command as any).implementation();

    expect(mockWtcDifficultyService.calculateDifficulty).toHaveBeenCalledWith(
      expect.objectContaining({
        betAmount: 100,
        regularWalletBalance: 5000,
      }),
      false, // useLegacyRng = false
      [0.1, 0.5, 0.9], // mock random numbers
    );
  });

  it('should throw ValidationException when betAmount is negative', async () => {
    (command as any)._input = {
      ...baseInput,
      payload: { betAmount: -10, betType: 'standard' },
    };

    await expect((command as any).implementation()).rejects.toThrow();
  });

  it('should throw when aggregator returns null', async () => {
    mockAggregatorService.call.mockResolvedValue(null);

    await expect((command as any).implementation()).rejects.toThrow(
      BadRequestException,
    );
  });
});
