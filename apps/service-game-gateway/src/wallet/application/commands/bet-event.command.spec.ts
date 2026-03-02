import { ApiErrorCode } from '@wtfstudios/common';

import { GameRound } from '../../../game-round/domain/entities/game-round.entity';
import {
  GameEventType,
  GameRoundStatus,
} from '../../../game-round/domain/enums/game-round.enum';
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
});
