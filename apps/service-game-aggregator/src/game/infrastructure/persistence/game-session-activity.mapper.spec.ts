import { GameSessionActivity as GameSessionActivityEntity } from '@wtfstudios/db-client-aggregator';

import { GameSessionActivity } from '../../domain/entities/game-session-activity.entity';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';
import { GameSessionActivityMapper } from './game-session-activity.mapper';

describe('GameSessionActivityMapper', () => {
  describe('toDto', () => {
    it('maps a database entity to a domain GameSessionActivity', () => {
      const entity: GameSessionActivityEntity = {
        id: 'activity-1',
        session_id: 'session-1',
        activity: 'CREATED',
        details: { key: 'value' },
        ip_address: '192.168.1.1',
        user_agent: 'Mozilla/5.0',
        created_at: new Date(),
      };

      const dto = GameSessionActivityMapper.toDto(entity);

      expect(dto).toBeInstanceOf(GameSessionActivity);
      expect(dto.gameSessionActivityId).toBe('activity-1');
      expect(dto.sessionId).toBe('session-1');
      expect(dto.activity).toBe(GameSessionActivityType.CREATED);
      expect(dto.details).toEqual({ key: 'value' });
      expect(dto.ipAddress).toBe('192.168.1.1');
      expect(dto.userAgent).toBe('Mozilla/5.0');
    });

    it('omits ipAddress and userAgent when null', () => {
      const entity: GameSessionActivityEntity = {
        id: 'activity-1',
        session_id: 'session-1',
        activity: 'BET_PLACED',
        details: null,
        ip_address: null,
        user_agent: null,
        created_at: new Date(),
      };

      const dto = GameSessionActivityMapper.toDto(entity);

      expect(dto.ipAddress).toBeUndefined();
      expect(dto.userAgent).toBeUndefined();
    });
  });

  describe('toWhereEntity', () => {
    it('maps all provided fields', () => {
      const activity = new GameSessionActivity({
        gameSessionActivityId: 'activity-1',
        sessionId: 'session-1',
        activity: GameSessionActivityType.CREATED,
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
      });

      const where = GameSessionActivityMapper.toWhereEntity(activity);

      expect(where).toEqual({
        id: 'activity-1',
        session_id: 'session-1',
        activity: 'CREATED',
        ip_address: '192.168.1.1',
        user_agent: 'Mozilla/5.0',
      });
    });

    it('omits undefined fields', () => {
      const partial: Partial<GameSessionActivity> = {
        sessionId: 'session-1',
      } as Partial<GameSessionActivity>;

      const where = GameSessionActivityMapper.toWhereEntity(partial);

      expect(where).toEqual({ session_id: 'session-1' });
    });

    it('returns empty object when no fields provided', () => {
      const where = GameSessionActivityMapper.toWhereEntity({});

      expect(where).toEqual({});
    });
  });

  describe('toCreateEntity', () => {
    it('maps a domain entity to a Prisma create input', () => {
      const activity = new GameSessionActivity({
        sessionId: 'session-1',
        activity: GameSessionActivityType.BET_PLACED,
        details: { amount: 50 },
        ipAddress: '10.0.0.1',
        userAgent: 'TestAgent',
      });

      const createInput = GameSessionActivityMapper.toCreateEntity(activity);

      expect(createInput).toEqual({
        session: { connect: { id: 'session-1' } },
        activity: 'BET_PLACED',
        details: { amount: 50 },
        ip_address: '10.0.0.1',
        user_agent: 'TestAgent',
      });
    });

    it('omits optional fields when not provided', () => {
      const activity = new GameSessionActivity({
        sessionId: 'session-1',
        activity: GameSessionActivityType.EXPIRED,
      });

      const createInput = GameSessionActivityMapper.toCreateEntity(activity);

      expect(createInput).toEqual({
        session: { connect: { id: 'session-1' } },
        activity: 'EXPIRED',
      });
    });
  });
});
