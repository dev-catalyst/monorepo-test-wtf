import { GameSessionActivity } from '../../domain/entities/game-session-activity.entity';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';
import { GameSessionActivityService } from './game-session-activity.service';

describe('GameSessionActivityService', () => {
  let service: GameSessionActivityService;
  let dbContext: any;
  let request: any;

  beforeEach(() => {
    dbContext = {
      gameSessionActivityRepository: {
        create: jest.fn(),
      },
    };

    request = {
      headers: {
        'user-agent': 'TestAgent/1.0',
      },
      ip: '127.0.0.1',
    };

    service = new GameSessionActivityService(request, dbContext);
  });

  it('logs activity with correct entity fields', async () => {
    const details = { gameId: 'game-1' };

    await service.logActivity(
      'session-1',
      GameSessionActivityType.CREATED,
      details,
    );

    expect(
      dbContext.gameSessionActivityRepository.create,
    ).toHaveBeenCalledTimes(1);
    const entity: GameSessionActivity =
      dbContext.gameSessionActivityRepository.create.mock.calls[0][0];

    expect(entity.sessionId).toBe('session-1');
    expect(entity.activity).toBe(GameSessionActivityType.CREATED);
    expect(entity.details).toEqual({ gameId: 'game-1' });
    expect(entity.ipAddress).toBe('127.0.0.1');
    expect(entity.userAgent).toBe('TestAgent/1.0');
  });

  it('extracts IP from x-forwarded-for header', async () => {
    request.headers['x-forwarded-for'] = '10.0.0.1, 10.0.0.2, 10.0.0.3';

    await service.logActivity('session-1', GameSessionActivityType.BET_PLACED);

    const entity: GameSessionActivity =
      dbContext.gameSessionActivityRepository.create.mock.calls[0][0];
    expect(entity.ipAddress).toBe('10.0.0.1');
  });

  it('falls back to request.ip when x-forwarded-for is absent', async () => {
    request.ip = '192.168.1.1';

    await service.logActivity('session-1', GameSessionActivityType.BET_PLACED);

    const entity: GameSessionActivity =
      dbContext.gameSessionActivityRepository.create.mock.calls[0][0];
    expect(entity.ipAddress).toBe('192.168.1.1');
  });

  it('falls back to socket.remoteAddress', async () => {
    delete request.ip;
    request.socket = { remoteAddress: '172.16.0.1' };

    await service.logActivity('session-1', GameSessionActivityType.BET_PLACED);

    const entity: GameSessionActivity =
      dbContext.gameSessionActivityRepository.create.mock.calls[0][0];
    expect(entity.ipAddress).toBe('172.16.0.1');
  });

  it('defaults ipAddress to unknown when no IP info available', async () => {
    delete request.ip;
    delete request.socket;

    await service.logActivity('session-1', GameSessionActivityType.BET_PLACED);

    const entity: GameSessionActivity =
      dbContext.gameSessionActivityRepository.create.mock.calls[0][0];
    expect(entity.ipAddress).toBe('unknown');
  });

  it('defaults userAgent to unknown when header is missing', async () => {
    delete request.headers['user-agent'];

    await service.logActivity('session-1', GameSessionActivityType.BET_PLACED);

    const entity: GameSessionActivity =
      dbContext.gameSessionActivityRepository.create.mock.calls[0][0];
    expect(entity.userAgent).toBe('unknown');
  });

  it('logs activity without details', async () => {
    await service.logActivity('session-1', GameSessionActivityType.EXPIRED);

    const entity: GameSessionActivity =
      dbContext.gameSessionActivityRepository.create.mock.calls[0][0];
    expect(entity.details).toBeUndefined();
  });
});
