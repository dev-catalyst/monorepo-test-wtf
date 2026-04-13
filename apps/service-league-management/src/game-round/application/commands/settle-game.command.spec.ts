import { BadRequestException } from '@nestjs/common';

import { GameID } from '../../../game-difficulty/domain/enums/game-id.enum';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';
import { SettleGameCommand } from './settle-game.command';

// Mock crypto-utils
jest.mock('../../../common/domain/utils/crypto-utils', () => ({
  decryptBase64: jest.fn(() =>
    JSON.stringify({ selectedAnimal: 'dog', positions: { dog: 1 } }),
  ),
}));

describe('SettleGameCommand', () => {
  let command: SettleGameCommand;
  let mockAggregatorService: { call: jest.Mock };
  let mockWtcResultService: {
    calculateWinLossResult: jest.Mock;
    calculateJackpot: jest.Mock;
  };
  let mockStgResultService: {
    calculateWinLossResult: jest.Mock;
    calculateJackpot: jest.Mock;
  };
  let mockDbContext: {
    gameRoundRepository: {
      findById: jest.Mock;
      getLastGameResult: jest.Mock;
      updateGameResult: jest.Mock;
    };
    prizePoolRepository: { findByMerchantAndGame: jest.Mock };
    jackpotPoolRepository: { findByMerchantAndGame: jest.Mock };
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
  };
  let mockEventDispatcher: { dispatchEvents: jest.Mock };
  let mockConfigService: { get: jest.Mock };

  const baseInput = {
    merchantId: 'merchant-1',
    gameId: GameID.STG,
    userId: 'player-1',
    sessionId: 'session-1',
    roundId: 'round-1',
    payload: 'encrypted-payload',
  };

  const stgRound = {
    id: 'round-1',
    merchantId: 'merchant-1',
    gameId: GameID.STG,
    userId: 'player-1',
    sessionId: 'session-1',
    status: GameRoundStatus.STARTED,
    betAmount: 100,
    resultMeta: {
      predeterminedOutcome: {
        outcome: '93%',
        multiplier: 2,
      },
    },
  };

  const wtcRound = {
    id: 'round-1',
    merchantId: 'merchant-1',
    gameId: GameID.WTC,
    userId: 'player-1',
    sessionId: 'session-1',
    status: GameRoundStatus.STARTED,
    betAmount: 100,
    resultMeta: null,
  };

  beforeEach(() => {
    mockAggregatorService = { call: jest.fn() };
    mockWtcResultService = {
      calculateWinLossResult: jest.fn(),
      calculateJackpot: jest.fn().mockReturnValue(0),
    };
    mockStgResultService = {
      calculateWinLossResult: jest.fn(),
      calculateJackpot: jest.fn(),
    };
    mockEventDispatcher = { dispatchEvents: jest.fn() };

    mockDbContext = {
      gameRoundRepository: {
        findById: jest.fn().mockResolvedValue(stgRound),
        getLastGameResult: jest.fn().mockResolvedValue(null),
        updateGameResult: jest.fn().mockResolvedValue({
          id: 'round-1',
          status: GameRoundStatus.COMPLETED,
          updatedAt: new Date(),
        }),
      },
      prizePoolRepository: {
        findByMerchantAndGame: jest.fn().mockResolvedValue({ balance: 5000 }),
      },
      jackpotPoolRepository: {
        findByMerchantAndGame: jest.fn().mockResolvedValue({ balance: 500 }),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    mockConfigService = {
      get: jest.fn((key: string) => {
        const config: Record<string, string> = {
          GAME_RESULT_ENCRYPTION_KEY: 'mock-encrypt-key1',
        };
        return config[key];
      }),
    };

    command = new SettleGameCommand(
      mockAggregatorService as any,
      mockWtcResultService as any,
      mockConfigService as any,
    );

    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = mockEventDispatcher;
    (command as any)._input = baseInput;

    mockAggregatorService.call.mockResolvedValue({
      status: 'success',
      transaction_id: 'txn-1',
    });
  });

  // --- STG Tests ---

  describe('STG settlement', () => {
    it('should settle STG round with winning predetermined outcome', async () => {
      const result = await (command as any).implementation();

      expect(result.transactionId).toBe('txn-1');
      expect(result.roundId).toBe('round-1');
      expect(result.gamePrize).toEqual({
        jackpotWon: false,
        jackpotAmount: 0,
        regularPrize: 200, // betAmount(100) * multiplier(2) = 200
      });
    });

    it('should calculate correct win amount for STG winning outcome', async () => {
      await (command as any).implementation();

      expect(
        mockDbContext.gameRoundRepository.updateGameResult,
      ).toHaveBeenCalledWith(
        'round-1',
        GameRoundStatus.STARTED,
        GameRoundStatus.COMPLETED,
        {
          winLoss: 200,
          jpWon: 0,
          resultMeta: {
            predeterminedOutcome: { outcome: '93%', multiplier: 2 },
            outcome: '93%',
            multiplier: 2,
          },
        },
      );
    });

    it('should settle STG round with losing outcome (0x multiplier)', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {
          predeterminedOutcome: {
            outcome: '85% OR Below',
            multiplier: 0,
          },
        },
      });

      const result = await (command as any).implementation();

      expect(result.gamePrize.regularPrize).toBe(0); // max(winLoss, 0) where winLoss = -100
      expect(
        mockDbContext.gameRoundRepository.updateGameResult,
      ).toHaveBeenCalledWith(
        'round-1',
        GameRoundStatus.STARTED,
        GameRoundStatus.COMPLETED,
        {
          winLoss: -100,
          jpWon: 0,
          resultMeta: {
            predeterminedOutcome: { outcome: '85% OR Below', multiplier: 0 },
            outcome: '85% OR Below',
            multiplier: 0,
          },
        },
      );
    });

    it('should settle STG round with 1x multiplier (break even)', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {
          predeterminedOutcome: {
            outcome: '89%',
            multiplier: 1,
          },
        },
      });

      const result = await (command as any).implementation();

      expect(result.gamePrize.regularPrize).toBe(100); // 100 * 1 = 100
    });

    it('should settle STG round with highest multiplier (5x)', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        betAmount: 50,
        resultMeta: {
          predeterminedOutcome: {
            outcome: '100%',
            multiplier: 5,
          },
        },
      });

      const result = await (command as any).implementation();

      expect(result.gamePrize.regularPrize).toBe(250); // 50 * 5
    });

    it('should throw when predeterminedOutcome is missing for STG', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: null,
      });

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when resultMeta has no predeterminedOutcome for STG', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {},
      });

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should not call StgResultService for STG settlement', async () => {
      await (command as any).implementation();

      expect(
        mockStgResultService.calculateWinLossResult,
      ).not.toHaveBeenCalled();
      expect(mockStgResultService.calculateJackpot).not.toHaveBeenCalled();
    });

    it('should preserve existing resultMeta fields on settlement', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {
          predeterminedOutcome: { outcome: '95%', multiplier: 2.5 },
          gameDifficulty: { level: 2, shakeIntensity: 0.1 },
        },
      });

      await (command as any).implementation();

      const updateCall =
        mockDbContext.gameRoundRepository.updateGameResult.mock.calls[0][3];
      expect(updateCall.resultMeta.gameDifficulty).toEqual({
        level: 2,
        shakeIntensity: 0.1,
      });
      expect(updateCall.resultMeta.predeterminedOutcome).toEqual({
        outcome: '95%',
        multiplier: 2.5,
      });
      expect(updateCall.resultMeta.outcome).toBe('95%');
      expect(updateCall.resultMeta.multiplier).toBe(2.5);
    });

    it('should throw when multiplier is NaN', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {
          predeterminedOutcome: { outcome: '93%', multiplier: 'invalid' },
        },
      });

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should treat null multiplier as 0 (loss)', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {
          predeterminedOutcome: { outcome: '93%', multiplier: null },
        },
      });

      const result = await (command as any).implementation();

      expect(result.gamePrize.regularPrize).toBe(0);
    });

    it('should throw when outcome is empty string', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {
          predeterminedOutcome: { outcome: '', multiplier: 2 },
        },
      });

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when outcome is not a string', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {
          predeterminedOutcome: { outcome: 123, multiplier: 2 },
        },
      });

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should call aggregator with correct payout for STG win', async () => {
      await (command as any).implementation();

      expect(mockAggregatorService.call).toHaveBeenCalledWith({
        action: 'WIN',
        amount: 200,
        session_id: 'session-1',
        round_id: 'round-1',
      });
    });

    it('should call aggregator with 0 payout for STG loss', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        resultMeta: {
          predeterminedOutcome: { outcome: '85% OR Below', multiplier: 0 },
        },
      });

      await (command as any).implementation();

      expect(mockAggregatorService.call).toHaveBeenCalledWith({
        action: 'WIN',
        amount: 0,
        session_id: 'session-1',
        round_id: 'round-1',
      });
    });
  });

  // --- WTC Tests ---

  describe('WTC settlement', () => {
    beforeEach(() => {
      (command as any)._input = { ...baseInput, gameId: GameID.WTC };
      mockDbContext.gameRoundRepository.findById.mockResolvedValue(wtcRound);
      mockWtcResultService.calculateWinLossResult.mockReturnValue({
        position: 1,
        payout: 300,
        result: {
          selectedAnimal: 'dog',
          positions: { dog: 1 },
          gamesCount: 1,
          gamesWon: 1,
          firstPlaces: 1,
          secondPlaces: 0,
          thirdPlaces: 0,
        },
      });
    });

    it('should settle WTC round using WtcResultService', async () => {
      const result = await (command as any).implementation();

      expect(result.transactionId).toBe('txn-1');
      expect(result.gamePrize.regularPrize).toBe(300);
      expect(mockWtcResultService.calculateWinLossResult).toHaveBeenCalled();
    });

    it('should calculate WTC jackpot', async () => {
      mockWtcResultService.calculateJackpot.mockReturnValue(500);

      const result = await (command as any).implementation();

      expect(result.gamePrize.jackpotWon).toBe(true);
      expect(result.gamePrize.jackpotAmount).toBe(500);
    });
  });

  // --- Common Error Cases ---

  describe('error handling', () => {
    it('should throw when roundId is empty', async () => {
      (command as any)._input = { ...baseInput, roundId: '' };

      await expect((command as any).implementation()).rejects.toThrow();
    });

    it('should throw when roundId is whitespace', async () => {
      (command as any)._input = { ...baseInput, roundId: '  ' };

      await expect((command as any).implementation()).rejects.toThrow();
    });

    it('should throw when round is not found', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue(null);

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when round status is not STARTED', async () => {
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        status: GameRoundStatus.COMPLETED,
      });

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when prize pool is not found', async () => {
      mockDbContext.prizePoolRepository.findByMerchantAndGame.mockResolvedValue(
        null,
      );

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when jackpot pool is not found', async () => {
      mockDbContext.jackpotPoolRepository.findByMerchantAndGame.mockResolvedValue(
        null,
      );

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw for unsupported game type', async () => {
      (command as any)._input = { ...baseInput, gameId: 'unknown-game' };
      mockDbContext.gameRoundRepository.findById.mockResolvedValue({
        ...stgRound,
        gameId: 'unknown-game',
      });

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when aggregator call fails', async () => {
      mockAggregatorService.call.mockResolvedValue({ status: 'failed' });

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when aggregator returns null', async () => {
      mockAggregatorService.call.mockResolvedValue(null);

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw when aggregator service throws', async () => {
      mockAggregatorService.call.mockRejectedValue(new Error('Network error'));

      await expect((command as any).implementation()).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
