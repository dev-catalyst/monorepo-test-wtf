import { RaffleTicket } from '../../domain/entities/raffle-ticket.entity';
import { RaffleTicketMapper } from './raffle-ticket.mapper';

describe('RaffleTicketMapper', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('toCreateEntity', () => {
    it('should map entity to create data', () => {
      const createdAt = new Date('2024-01-01');
      const input = new RaffleTicket({
        id: 'id-1',
        playerId: 'player-1',
        raceId: 'race-1',
        tickets: 10,
        transactionId: 'tx-1',
        createdAt,
      });

      const result = RaffleTicketMapper.toCreateEntity(input);

      expect(result).toEqual({
        id: 'id-1',
        player_id: 'player-1',
        race_id: 'race-1',
        tickets: 10,
        status: 'pending',
        transaction_id: 'tx-1',
        created_at: createdAt,
      });
    });

    it('should default createdAt to now', () => {
      const input = new RaffleTicket({
        id: 'id-2',
        playerId: 'player-2',
        raceId: 'race-2',
        tickets: 5,
        transactionId: 'tx-2',
      });

      const result = RaffleTicketMapper.toCreateEntity(input);

      expect(result.created_at).toBeInstanceOf(Date);
    });
  });

  describe('toUpdateEntity', () => {
    it('should map only provided fields', () => {
      const result = RaffleTicketMapper.toUpdateEntity({
        playerId: 'player-1',
        tickets: 20,
      } as Partial<RaffleTicket>);

      expect(result).toMatchObject({
        player_id: 'player-1',
        tickets: 20,
      });
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should include all fields when provided', () => {
      const result = RaffleTicketMapper.toUpdateEntity({
        playerId: 'p1',
        raceId: 'r1',
        tickets: 50,
        status: 'failed',
        transactionId: 'tx-1',
      } as Partial<RaffleTicket>);

      expect(result).toMatchObject({
        player_id: 'p1',
        race_id: 'r1',
        tickets: 50,
        status: 'failed',
        transaction_id: 'tx-1',
      });
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should return only updated_at if no fields provided', () => {
      const result = RaffleTicketMapper.toUpdateEntity(
        {} as Partial<RaffleTicket>,
      );

      expect(result).toEqual({
        updated_at: expect.any(Date),
      });
    });
  });

  describe('toWhereEntity', () => {
    it('should map all provided filters', () => {
      const result = RaffleTicketMapper.toWhereEntity({
        id: 'id-1',
        playerId: 'player-1',
        raceId: 'race-1',
        transactionId: 'tx-1',
        status: 'pending',
      } as Partial<RaffleTicket>);

      expect(result).toEqual({
        id: 'id-1',
        player_id: 'player-1',
        race_id: 'race-1',
        transaction_id: 'tx-1',
        status: 'pending',
      });
    });

    it('should return empty object if no filters provided', () => {
      const result = RaffleTicketMapper.toWhereEntity(
        {} as Partial<RaffleTicket>,
      );

      expect(result).toEqual({});
    });
  });

  describe('toDto', () => {
    it('should map db record to domain entity', () => {
      const db = {
        id: 'id-1',
        player_id: 'player-1',
        race_id: 'race-1',
        tickets: 10,
        status: 'pending',
        transaction_id: 'tx-1',
        created_at: new Date('2024-01-01'),
        updated_at: new Date('2024-01-02'),
      };

      const result = RaffleTicketMapper.toDto(db);

      expect(result).toBeInstanceOf(RaffleTicket);
      expect(result.id).toBe('id-1');
      expect(result.playerId).toBe('player-1');
      expect(result.raceId).toBe('race-1');
      expect(result.tickets).toBe(10);
      expect(result.status).toBe('pending');
      expect(result.transactionId).toBe('tx-1');
      expect(result.createdAt).toEqual(db.created_at);
      expect(result.updatedAt).toEqual(db.updated_at);
    });
  });
});
