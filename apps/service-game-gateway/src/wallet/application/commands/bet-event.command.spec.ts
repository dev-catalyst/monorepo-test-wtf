import { ApiErrorCode } from '@wtfstudios/common';
import { GameEventType, GameRoundStatus } from '@wtfstudios/game-client';

import { makeMetricsCollectorMock } from '../../../common/application/metrics/__test-helpers__/metrics-collector.mock';
import { GameRound } from '../../../game-round/domain/entities/game-round.entity';
import { GameSeed } from '../../../seed/domain/entities/game-seed.entity';
import { BetEventCommand } from './bet-event.command';

jest.mock('@wtfstudios/rng', () => ({
  createSeedPair: jest.fn().mockReturnValue({
    serverSeed: 'server-seed-abc',
    serverSeedHash: 'hash-abc',
    clientSeed: 'client-seed-abc',
  }),
  generateRandomNumbers: jest.fn().mockReturnValue([0.5, 0.3]),
  computeCombinedHash: jest.fn().mockReturnValue('combined-hash-xyz'),
}));

const { createSeedPair, generateRandomNumbers } =
  jest.requireMock('@wtfstudios/rng');

describe('BetEventCommand', () => {
  let command: BetEventCommand;
  let mockMathModelService: {
    computeResult: jest.Mock;
    getRandomNumberCount: jest.Mock;
    isMultiStep: jest.Mock;
    getMultipliers: jest.Mock;
  };
  let mockSessionContext: {
    sessionId: string;
    playerId: string;
    merchantId: string;
    currency: string;
    gameId: string;
  };
  let mockDbContext: {
    gameRoundRepository: { get: jest.Mock; update: jest.Mock };
    gameSeedRepository: {
      findActiveSeed: jest.Mock;
      create: jest.Mock;
      incrementNonce: jest.Mock;
      findById: jest.Mock;
    };
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
  };

  const activeSeed = new GameSeed({
    id: 'seed-1',
    playerId: 'player-1',
    merchantId: 'merchant-1',
    serverSeed: 'server-seed-123',
    serverSeedHash: 'hash-123',
    clientSeed: 'client-seed-123',
    nonce: 5,
  });

  const makeGameRound = (
    overrides?: Partial<ConstructorParameters<typeof GameRound>[0]>,
  ) =>
    new GameRound({
      gameRoundId: 'round-123',
      currency: 'USD' as any,
      gameId: 'game-1',
      merchantId: 'merchant-1',
      playerId: 'player-1',
      sessionId: 'session-1',
      status: GameRoundStatus.WAGERED,
      betAmount: 50,
      ...overrides,
    });

  beforeEach(() => {
    jest.clearAllMocks();

    mockMathModelService = {
      computeResult: jest.fn().mockReturnValue({
        outcome: 'Win 7',
        result: 7,
        multiplier: 1.5,
      }),
      getRandomNumberCount: jest.fn().mockReturnValue(2),
      isMultiStep: jest.fn().mockReturnValue(false),
      getMultipliers: jest.fn().mockReturnValue(null),
    };
    mockSessionContext = {
      sessionId: 'session-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      currency: 'USD',
      gameId: 'game-1',
    };
    mockDbContext = {
      gameRoundRepository: {
        get: jest.fn(),
        update: jest.fn(),
      },
      gameSeedRepository: {
        findActiveSeed: jest.fn(),
        findById: jest.fn(),
        create: jest.fn(),
        incrementNonce: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    command = new BetEventCommand(
      mockMathModelService as any,
      mockSessionContext as any,
    );

    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = { dispatchEvents: jest.fn() };
    (command as any)._metricsCollector = makeMetricsCollectorMock();
  });

  it('should compute result and return event output when active seed exists', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(
      activeSeed,
    );

    const updatedSeed = new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'server-seed-123',
      serverSeedHash: 'hash-123',
      clientSeed: 'client-seed-123',
      nonce: 7,
    });
    mockDbContext.gameSeedRepository.incrementNonce.mockResolvedValue(
      updatedSeed,
    );

    const result = await command.execute({
      round_id: 'round-123',
      event_type: GameEventType.FLUSH_EVENT,
      hash: 'test-hash',
    });

    expect(result.round_id).toBe('round-123');
    expect(result.event_type).toBe(GameEventType.FLUSH_EVENT);
    expect(result.is_round_closed).toBe(true);
    expect(result.round_results).toEqual({
      outcome: 'Win 7',
      result: 7,
      multiplier: 1.5,
    });
    expect(
      mockDbContext.gameSeedRepository.findActiveSeed,
    ).toHaveBeenCalledWith('player-1', 'merchant-1');
    expect(
      mockDbContext.gameSeedRepository.incrementNonce,
    ).toHaveBeenCalledWith('seed-1', 2);
    expect(generateRandomNumbers).toHaveBeenCalledWith(
      'server-seed-123',
      'client-seed-123',
      6,
      2,
    );
    expect(mockMathModelService.computeResult).toHaveBeenCalledWith(
      GameEventType.FLUSH_EVENT,
      [0.5, 0.3],
      undefined,
    );
    expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith({
      gameRoundId: 'round-123',
      winAmount: 75,
      isRoundClosed: true,
      eventType: GameEventType.FLUSH_EVENT,
      riskLevel: null,
      seedId: 'seed-1',
      seedNonce: 6,
      resultHash: 'combined-hash-xyz',
    });
  });

  it('should auto-create seed when no active seed exists', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(null);

    const createdSeed = new GameSeed({
      id: 'seed-new',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'server-seed-abc',
      serverSeedHash: 'hash-abc',
      clientSeed: 'client-seed-abc',
      nonce: 0,
    });
    mockDbContext.gameSeedRepository.create.mockResolvedValue(createdSeed);

    const updatedSeed = new GameSeed({
      id: 'seed-new',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'server-seed-abc',
      serverSeedHash: 'hash-abc',
      clientSeed: 'client-seed-abc',
      nonce: 2,
    });
    mockDbContext.gameSeedRepository.incrementNonce.mockResolvedValue(
      updatedSeed,
    );

    const result = await command.execute({
      round_id: 'round-123',
      event_type: GameEventType.PLINKO_DROP,
      hash: 'test-hash',
    });

    expect(result.is_round_closed).toBe(true);
    expect(createSeedPair).toHaveBeenCalled();
    expect(mockDbContext.gameSeedRepository.create).toHaveBeenCalled();
    expect(
      mockDbContext.gameSeedRepository.incrementNonce,
    ).toHaveBeenCalledWith('seed-new', 2);
  });

  it('should recover from race condition when seed creation fails', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockDbContext.gameSeedRepository.findActiveSeed
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(activeSeed);
    mockDbContext.gameSeedRepository.create.mockRejectedValue(
      new Error('Unique constraint violation'),
    );

    const updatedSeed = new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'server-seed-123',
      serverSeedHash: 'hash-123',
      clientSeed: 'client-seed-123',
      nonce: 7,
    });
    mockDbContext.gameSeedRepository.incrementNonce.mockResolvedValue(
      updatedSeed,
    );

    const result = await command.execute({
      round_id: 'round-123',
      event_type: GameEventType.FLUSH_EVENT,
      hash: 'test-hash',
    });

    expect(result.is_round_closed).toBe(true);
    expect(
      mockDbContext.gameSeedRepository.findActiveSeed,
    ).toHaveBeenCalledTimes(2);
  });

  it('should throw INTERNAL_SERVICE_ERROR when race condition recovery also fails', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(null);
    mockDbContext.gameSeedRepository.create.mockRejectedValue(
      new Error('Unique constraint violation'),
    );

    await expect(
      command.execute({
        round_id: 'round-123',
        event_type: GameEventType.FLUSH_EVENT,
        hash: 'test-hash',
      }),
    ).rejects.toMatchObject(
      expect.objectContaining({
        response: expect.objectContaining({
          error: expect.objectContaining({
            code: ApiErrorCode.INTERNAL_SERVICE_ERROR,
          }),
        }),
      }),
    );
  });

  it('should throw ROUND_NOT_FOUND when round does not exist', async () => {
    mockDbContext.gameRoundRepository.get.mockResolvedValue(null);

    await expect(
      command.execute({
        round_id: 'round-missing',
        event_type: GameEventType.FLUSH_EVENT,
        hash: 'test-hash',
      }),
    ).rejects.toMatchObject(
      expect.objectContaining({
        response: expect.objectContaining({
          error: expect.objectContaining({
            code: ApiErrorCode.ROUND_NOT_FOUND,
          }),
        }),
      }),
    );
    expect(
      mockDbContext.gameSeedRepository.findActiveSeed,
    ).not.toHaveBeenCalled();
  });

  it('should throw INVALID_ROUND_STATUS when round is not WAGERED', async () => {
    const gameRound = makeGameRound({ status: GameRoundStatus.COMPLETED });
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);

    await expect(
      command.execute({
        round_id: 'round-123',
        event_type: GameEventType.FLUSH_EVENT,
        hash: 'test-hash',
      }),
    ).rejects.toMatchObject(
      expect.objectContaining({
        response: expect.objectContaining({
          error: expect.objectContaining({
            code: ApiErrorCode.INVALID_ROUND_STATUS,
          }),
        }),
      }),
    );
    expect(
      mockDbContext.gameSeedRepository.findActiveSeed,
    ).not.toHaveBeenCalled();
  });

  it('should pass event data to computeResult', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(
      activeSeed,
    );

    const updatedSeed = new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'server-seed-123',
      serverSeedHash: 'hash-123',
      clientSeed: 'client-seed-123',
      nonce: 7,
    });
    mockDbContext.gameSeedRepository.incrementNonce.mockResolvedValue(
      updatedSeed,
    );

    const eventData = { riskLevel: 'high', rows: 16 };
    await command.execute({
      round_id: 'round-123',
      event_type: GameEventType.PLINKO_DROP,
      data: eventData,
      hash: 'test-hash',
    });

    expect(mockMathModelService.computeResult).toHaveBeenCalledWith(
      GameEventType.PLINKO_DROP,
      [0.5, 0.3],
      eventData,
    );
  });

  it('should throw without starting transaction when round not found', async () => {
    mockDbContext.gameRoundRepository.get.mockResolvedValue(null);

    await expect(
      command.execute({
        round_id: 'round-123',
        event_type: GameEventType.FLUSH_EVENT,
        hash: 'test-hash',
      }),
    ).rejects.toThrow();

    // Validation now happens before the transaction starts (pre-tx phase),
    // so no transaction is started or rolled back.
    expect(mockDbContext.startTransaction).not.toHaveBeenCalled();
  });

  describe('multi-step rounds', () => {
    const LOW_MULTIPLIERS = [
      50, 37.49, 28.12, 21.09, 15.81, 11.87, 8.89, 6.66, 4.5, 3, 2, 1.5, 1.25,
      1, 0.75, 0.5, 0.3, 0.2,
    ];

    // result=13 means crash at Door 5 (18-13=5). Steps 1-5 are safe, step 6 crashes.
    const crashResult = { outcome: 'Door 5', result: 13, multiplier: 1 };

    beforeEach(() => {
      mockMathModelService.isMultiStep.mockReturnValue(true);
      mockMathModelService.getRandomNumberCount.mockReturnValue(1);
      mockMathModelService.getMultipliers.mockReturnValue({
        LOW: LOW_MULTIPLIERS,
      });
      mockMathModelService.computeResult.mockReturnValue(crashResult);
    });

    it('should return is_round_closed=false on a safe first step', async () => {
      const gameRound = makeGameRound({ currentStep: 0 });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(
        activeSeed,
      );

      const updatedSeed = new GameSeed({
        id: 'seed-1',
        playerId: 'player-1',
        merchantId: 'merchant-1',
        serverSeed: 'server-seed-123',
        serverSeedHash: 'hash-123',
        clientSeed: 'client-seed-123',
        nonce: 6,
      });
      mockDbContext.gameSeedRepository.incrementNonce.mockResolvedValue(
        updatedSeed,
      );

      const result = await command.execute({
        round_id: 'round-123',
        event_type: GameEventType.LADYBOY_PLAY,
        data: { risk_level: 'LOW' },
        hash: 'test-hash',
      });

      expect(result.is_round_closed).toBe(false);
      // Step 1, totalDoors=18, multiplier = LOW_MULTIPLIERS[18-1] = LOW_MULTIPLIERS[17] = 0.2
      expect(result.round_results?.outcome).toBe('Door 1');
      expect(result.round_results?.result).toBe(1);
      expect(result.round_results?.multiplier).toBe(0.2);
      expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          currentStep: 1,
          isRoundClosed: false,
          eventType: GameEventType.LADYBOY_PLAY,
          riskLevel: 'LOW',
          seedId: 'seed-1',
          winAmount: 50 * 0.2,
        }),
      );
    });

    it('should crash when step exceeds crash door number', async () => {
      // crashDoorNumber = 18 - 13 = 5, so step 6 should crash
      const gameRound = makeGameRound({
        currentStep: 5,
        seedId: 'seed-1',
        seedNonce: 6,
        riskLevel: 'LOW',
        eventType: GameEventType.LADYBOY_PLAY,
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(
        activeSeed,
      );
      mockDbContext.gameSeedRepository.findById.mockResolvedValue(activeSeed);

      const result = await command.execute({
        round_id: 'round-123',
        event_type: GameEventType.LADYBOY_PLAY,
        data: { risk_level: 'LOW' },
        hash: 'test-hash',
      });

      expect(result.is_round_closed).toBe(true);
      expect(result.round_results?.outcome).toBe('Crash');
      expect(result.round_results?.result).toBe(6);
      expect(result.round_results?.multiplier).toBe(0);
      expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          currentStep: 6,
          isRoundClosed: true,
          winAmount: 0,
        }),
      );
      // Should NOT increment nonce on subsequent steps
      expect(
        mockDbContext.gameSeedRepository.incrementNonce,
      ).not.toHaveBeenCalled();
      // Should use findById with stored seedId
      expect(mockDbContext.gameSeedRepository.findById).toHaveBeenCalledWith(
        'seed-1',
      );
    });

    it('should handle CASHOUT event', async () => {
      const gameRound = makeGameRound({
        currentStep: 3,
        eventType: GameEventType.LADYBOY_PLAY,
        riskLevel: 'LOW',
        seedId: 'seed-1',
        seedNonce: 6,
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);

      // getMultipliers is called with stored eventType, not CASHOUT
      mockMathModelService.getMultipliers.mockImplementation(
        (eventType: string) => {
          if (eventType === GameEventType.LADYBOY_PLAY) {
            return { LOW: LOW_MULTIPLIERS };
          }
          return null;
        },
      );

      const result = await command.execute({
        round_id: 'round-123',
        event_type: GameEventType.CASHOUT,
        hash: 'test-hash',
      });

      expect(result.is_round_closed).toBe(true);
      expect(result.round_results?.outcome).toBe('Cashout');
      // currentStep=3, totalDoors=18, multiplier = LOW_MULTIPLIERS[18-3] = LOW_MULTIPLIERS[15] = 0.5
      expect(result.round_results?.multiplier).toBe(0.5);
      expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          isRoundClosed: true,
          winAmount: 50 * 0.5,
        }),
      );
      // No seed operations for cashout
      expect(
        mockDbContext.gameSeedRepository.incrementNonce,
      ).not.toHaveBeenCalled();
    });

    it('should reject CASHOUT with currentStep=0', async () => {
      const gameRound = makeGameRound({ currentStep: 0 });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);

      await expect(
        command.execute({
          round_id: 'round-123',
          event_type: GameEventType.CASHOUT,
          hash: 'test-hash',
        }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.INVALID_ROUND_STATUS,
            }),
          }),
        }),
      );
    });

    it('should reject step when round is already closed', async () => {
      const gameRound = makeGameRound({
        currentStep: 3,
        isRoundClosed: true,
        seedId: 'seed-1',
        seedNonce: 6,
        riskLevel: 'LOW',
        eventType: GameEventType.LADYBOY_PLAY,
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(
        activeSeed,
      );

      await expect(
        command.execute({
          round_id: 'round-123',
          event_type: GameEventType.LADYBOY_PLAY,
          data: { risk_level: 'LOW' },
          hash: 'test-hash',
        }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.INVALID_ROUND_STATUS,
            }),
          }),
        }),
      );
    });

    it('should throw when stored seed is not found for re-derivation', async () => {
      const gameRound = makeGameRound({
        currentStep: 2,
        seedId: 'missing-seed',
        seedNonce: 6,
        riskLevel: 'LOW',
        eventType: GameEventType.LADYBOY_PLAY,
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(
        activeSeed,
      );
      mockDbContext.gameSeedRepository.findById.mockResolvedValue(null);

      await expect(
        command.execute({
          round_id: 'round-123',
          event_type: GameEventType.LADYBOY_PLAY,
          data: { risk_level: 'LOW' },
          hash: 'test-hash',
        }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.INTERNAL_SERVICE_ERROR,
            }),
          }),
        }),
      );
    });

    it('should return safe step on subsequent steps', async () => {
      const gameRound = makeGameRound({
        currentStep: 2,
        seedId: 'seed-1',
        seedNonce: 6,
        riskLevel: 'LOW',
        eventType: GameEventType.LADYBOY_PLAY,
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(
        activeSeed,
      );
      mockDbContext.gameSeedRepository.findById.mockResolvedValue(activeSeed);

      const result = await command.execute({
        round_id: 'round-123',
        event_type: GameEventType.LADYBOY_PLAY,
        data: { risk_level: 'LOW' },
        hash: 'test-hash',
      });

      expect(result.is_round_closed).toBe(false);
      expect(result.round_results?.outcome).toBe('Door 3');
      expect(result.round_results?.result).toBe(3);
      // Step 3, totalDoors=18, multiplier = LOW_MULTIPLIERS[18-3] = LOW_MULTIPLIERS[15] = 0.5
      expect(result.round_results?.multiplier).toBe(0.5);
    });

    it('should reject risk level change mid-game', async () => {
      const gameRound = makeGameRound({
        currentStep: 2,
        riskLevel: 'LOW',
        eventType: GameEventType.LADYBOY_PLAY,
        seedId: 'seed-1',
        seedNonce: 6,
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(
        activeSeed,
      );

      await expect(
        command.execute({
          round_id: 'round-123',
          event_type: GameEventType.LADYBOY_PLAY,
          data: { risk_level: 'HIGH' },
          hash: 'test-hash',
        }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.INVALID_PARAMETER_VALUE,
            }),
          }),
        }),
      );
    });
  });
});
