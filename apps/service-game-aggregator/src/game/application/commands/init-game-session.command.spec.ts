import {
  ApiErrorCode,
  BusinessLogicException,
  Currency,
  Language,
  MaxConcurrentSessionsException,
} from '@wtfstudios/common';
import { GameEventType } from '@wtfstudios/game-client';

import { Merchant } from '../../../merchant/domain/entities/merchant.entity';
import { GameSession } from '../../domain/entities/game-session.entity';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';
import { InitGameSessionCommand } from './init-game-session.command';

const MERCHANT_ID = 'merchant-1';

function createMerchant(
  overrides: Partial<{ maxConcurrentSessions: number }> = {},
) {
  return new Merchant({
    merchantId: MERCHANT_ID,
    name: 'Test Merchant',
    secretKey: 'secret',
    webhookUrl: 'https://example.com/webhook',
    ...overrides,
  });
}

function createSession(overrides: Partial<GameSession> = {}): GameSession {
  return new GameSession({
    gameSessionId: 'session-1',
    merchantId: MERCHANT_ID,
    gameId: 'game-1',
    playerId: 'player-1',
    currency: Currency.EUR,
    externalSessionId: 'ext-session-1',
    returnUrl: 'https://example.com/return',
    language: Language.EN,
    isDemo: false,
    status: GameSessionStatus.INITIATED,
    ...overrides,
  });
}

const DEFAULT_INPUT = {
  id: 'game-1',
  player_id: 'player-1',
  currency: Currency.EUR,
  session_id: 'ext-session-1',
  return_url: 'https://example.com/return',
  language: Language.EN,
  is_demo: false,
};

describe('InitGameSessionCommand', () => {
  let command: InitGameSessionCommand;
  let dbContext: any;
  let eventDispatcher: any;
  let request: any;
  let configService: any;
  let securityService: any;
  let sessionActivityService: any;

  beforeEach(() => {
    dbContext = {
      gameRepository: {
        get: jest.fn(),
      },
      merchantRepository: {
        get: jest.fn(),
      },
      gameSessionRepository: {
        countActiveSessions: jest.fn(),
        create: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      register: jest.fn(),
      dispatchEvents: jest.fn(),
    };

    request = {
      headers: { 'x-merchant-id': MERCHANT_ID },
    };

    configService = {
      get: jest.fn().mockReturnValue('false'),
      getOrThrow: jest.fn().mockReturnValue('https://launcher.example.com'),
    };

    securityService = {
      encrypt: jest.fn().mockReturnValue('encrypted-hash'),
    };

    sessionActivityService = {
      logActivity: jest.fn(),
    };

    command = new InitGameSessionCommand(
      request,
      configService,
      securityService,
      sessionActivityService,
    );
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  describe('concurrent session limit', () => {
    it('throws MaxConcurrentSessionsException when limit is reached', async () => {
      const merchant = createMerchant({ maxConcurrentSessions: 3 });
      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(3);

      await expect(command.execute(DEFAULT_INPUT)).rejects.toThrow(
        MaxConcurrentSessionsException,
      );

      expect(
        dbContext.gameSessionRepository.countActiveSessions,
      ).toHaveBeenCalledWith('player-1', MERCHANT_ID);
      expect(dbContext.gameSessionRepository.create).not.toHaveBeenCalled();
    });

    it('throws MaxConcurrentSessionsException when limit is exceeded', async () => {
      const merchant = createMerchant({ maxConcurrentSessions: 2 });
      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(5);

      await expect(command.execute(DEFAULT_INPUT)).rejects.toThrow(
        MaxConcurrentSessionsException,
      );
    });

    it('allows session creation when under the limit', async () => {
      const merchant = createMerchant({ maxConcurrentSessions: 3 });
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(2);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      const result = await command.execute(DEFAULT_INPUT);

      expect(result).toHaveProperty('url');
      expect(dbContext.gameSessionRepository.create).toHaveBeenCalled();
    });

    it('allows session creation when no active sessions exist', async () => {
      const merchant = createMerchant({ maxConcurrentSessions: 3 });
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      const result = await command.execute(DEFAULT_INPUT);

      expect(result).toHaveProperty('url');
    });

    it('uses merchant-specific max concurrent sessions value', async () => {
      const merchant = createMerchant({ maxConcurrentSessions: 1 });
      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(1);

      await expect(command.execute(DEFAULT_INPUT)).rejects.toThrow(
        MaxConcurrentSessionsException,
      );
    });

    it('uses default max (3) when merchant has no explicit setting', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(2);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      const result = await command.execute(DEFAULT_INPUT);

      expect(result).toHaveProperty('url');
    });
  });

  describe('game validation', () => {
    it('throws when game is not found', async () => {
      dbContext.gameRepository.get.mockResolvedValue(null);

      await expect(command.execute(DEFAULT_INPUT)).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.GAME_NOT_FOUND,
            }),
          }),
        }),
      );
    });
  });

  describe('merchant validation', () => {
    it('throws when merchant is not found', async () => {
      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(null);

      await expect(command.execute(DEFAULT_INPUT)).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.MERCHANT_NOT_FOUND,
            }),
          }),
        }),
      );
    });
  });

  describe('session creation failure', () => {
    it('throws SESSION_CREATION_FAILED when repository create fails', async () => {
      const merchant = createMerchant();
      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockRejectedValue(
        new Error('db error'),
      );

      await expect(command.execute(DEFAULT_INPUT)).rejects.toThrow(
        BusinessLogicException,
      );
    });
  });

  describe('successful session creation', () => {
    it('returns a URL with game params', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      const result = await command.execute(DEFAULT_INPUT);

      expect(result.url).toContain('https://launcher.example.com');
    });

    it('registers a session init event', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      await command.execute(DEFAULT_INPUT);

      expect(eventDispatcher.register).toHaveBeenCalledTimes(1);
    });

    it('returns encrypted URL when game.isEncrypted is true', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({
        gameId: 'game-1',
        isEncrypted: true,
      });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      const result = await command.execute(DEFAULT_INPUT);

      expect(result.url).toContain('hash=encrypted-hash');
      expect(securityService.encrypt).toHaveBeenCalled();
    });

    it('logs CREATED activity with session details', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({ gameId: 'game-1' });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      await command.execute(DEFAULT_INPUT);

      expect(sessionActivityService.logActivity).toHaveBeenCalledWith(
        session.gameSessionId,
        GameSessionActivityType.CREATED,
        {
          gameId: 'game-1',
          playerId: 'player-1',
          merchantId: MERCHANT_ID,
          currency: Currency.EUR,
          isDemo: false,
        },
      );
    });

    it('includes event_types in encrypted session hash', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({
        gameId: 'game-1',
        isEncrypted: true,
        eventTypes: [GameEventType.FLUSH_EVENT],
      });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      await command.execute(DEFAULT_INPUT);

      const encryptCall = securityService.encrypt.mock.calls[0][0];
      const parsed = JSON.parse(encryptCall);
      expect(parsed.event_types).toEqual([GameEventType.FLUSH_EVENT]);
    });

    it('includes empty event_types when game has none', async () => {
      const merchant = createMerchant();
      const session = createSession();

      dbContext.gameRepository.get.mockResolvedValue({
        gameId: 'game-1',
        isEncrypted: true,
        eventTypes: [],
      });
      dbContext.merchantRepository.get.mockResolvedValue(merchant);
      dbContext.gameSessionRepository.countActiveSessions.mockResolvedValue(0);
      dbContext.gameSessionRepository.create.mockResolvedValue(session);

      await command.execute(DEFAULT_INPUT);

      const encryptCall = securityService.encrypt.mock.calls[0][0];
      const parsed = JSON.parse(encryptCall);
      expect(parsed.event_types).toEqual([]);
    });
  });
});
