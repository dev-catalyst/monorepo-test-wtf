import { Game as GameEntity, Prisma } from '@wtfstudios/db-client-aggregator';
import { GameEventType } from '@wtfstudios/game-client';

import { Game } from '../../domain/entities/game.entity';
import { GameMapper } from './game.mapper';

describe('GameMapper', () => {
  describe('toDto', () => {
    it('maps a database entity to a domain Game', () => {
      const entity: GameEntity = {
        id: 'game-1',
        name: 'Test Game',
        image: 'https://example.com/image.png',
        type: 'slots',
        is_encrypted: true,
        url: 'https://launcher.example.com',
        currencies: ['USD', 'EUR'],
        created_at: new Date(),
        updated_at: new Date(),
        min_bet: new Prisma.Decimal(1),
        max_bet: new Prisma.Decimal(1000),
        bet_limits: null,
        event_types: [],
      };

      const game = GameMapper.toDto(entity);

      expect(game).toBeInstanceOf(Game);
      expect(game.gameId).toBe('game-1');
      expect(game.name).toBe('Test Game');
      expect(game.image).toBe('https://example.com/image.png');
      expect(game.type).toBe('slots');
      expect(game.isEncrypted).toBe(true);
      expect(game.url).toBe('https://launcher.example.com');
      expect(game.currencies).toEqual(['USD', 'EUR']);
    });

    it('maps null url to undefined', () => {
      const entity: GameEntity = {
        id: 'game-1',
        name: 'Test Game',
        image: 'img.png',
        type: 'slots',
        is_encrypted: false,
        url: null,
        currencies: [],
        created_at: new Date(),
        updated_at: new Date(),
        min_bet: new Prisma.Decimal(1),
        max_bet: new Prisma.Decimal(1000),
        bet_limits: null,
        event_types: [],
      };

      const game = GameMapper.toDto(entity);

      expect(game.url).toBeUndefined();
    });

    it('maps is_encrypted false correctly', () => {
      const entity: GameEntity = {
        id: 'game-1',
        name: 'Test Game',
        image: 'img.png',
        type: 'slots',
        is_encrypted: false,
        url: null,
        currencies: [],
        created_at: new Date(),
        updated_at: new Date(),
        min_bet: new Prisma.Decimal(1),
        max_bet: new Prisma.Decimal(1000),
        bet_limits: null,
        event_types: [],
      };

      const game = GameMapper.toDto(entity);

      expect(game.isEncrypted).toBe(false);
    });

    it('maps event_types array', () => {
      const entity: GameEntity = {
        id: 'game-1',
        name: 'Test Game',
        image: 'img.png',
        type: 'slots',
        is_encrypted: false,
        url: null,
        currencies: [],
        created_at: new Date(),
        updated_at: new Date(),
        min_bet: new Prisma.Decimal(1),
        max_bet: new Prisma.Decimal(1000),
        bet_limits: null,
        event_types: [GameEventType.FLUSH_EVENT],
      };

      const game = GameMapper.toDto(entity);

      expect(game.eventTypes).toEqual([GameEventType.FLUSH_EVENT]);
    });

    it('maps empty event_types to empty array', () => {
      const entity: GameEntity = {
        id: 'game-1',
        name: 'Test Game',
        image: 'img.png',
        type: 'slots',
        is_encrypted: false,
        url: null,
        currencies: [],
        created_at: new Date(),
        updated_at: new Date(),
        min_bet: new Prisma.Decimal(1),
        max_bet: new Prisma.Decimal(1000),
        bet_limits: null,
        event_types: [],
      };

      const game = GameMapper.toDto(entity);

      expect(game.eventTypes).toEqual([]);
    });
  });

  describe('toWhereEntity', () => {
    it('maps all provided fields', () => {
      const game = new Game({
        maxBet: 0,
        minBet: 0,
        gameId: 'game-1',
        name: 'Test Game',
        image: 'img.png',
        type: 'slots',
      });

      const where = GameMapper.toWhereEntity(game);

      expect(where).toEqual({
        id: 'game-1',
        name: 'Test Game',
        image: 'img.png',
        type: 'slots',
      });
    });

    it('omits undefined fields', () => {
      const partial: Partial<Game> = { gameId: 'game-1' } as Partial<Game>;

      const where = GameMapper.toWhereEntity(partial);

      expect(where).toEqual({ id: 'game-1' });
      expect(where).not.toHaveProperty('name');
      expect(where).not.toHaveProperty('image');
      expect(where).not.toHaveProperty('type');
    });

    it('returns empty object when no fields provided', () => {
      const where = GameMapper.toWhereEntity({});

      expect(where).toEqual({});
    });
  });
});
