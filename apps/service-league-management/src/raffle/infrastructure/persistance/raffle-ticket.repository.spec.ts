import { RaffleTicket } from '../../domain/entities/raffle-ticket.entity';
import { RaffleTicketMapper } from './raffle-ticket.mapper';
import { RaffleTicketRepository } from './raffle.repository';

describe('RaffleTicketRepository', () => {
  let repository: RaffleTicketRepository;

  let mockRepositoryTx: {
    create: jest.Mock;
    findFirst: jest.Mock;
    update: jest.Mock;
  };

  const dbEntity = {
    id: 'id-1',
    player_id: 'player-1',
    race_id: 'race-1',
    tickets: 10,
    status: 'pending',
    transaction_id: 'tx-1',
    created_at: new Date('2026-01-01'),
    updated_at: new Date('2026-01-01'),
  };

  const baseEntity = new RaffleTicket({
    id: 'id-1',
    playerId: 'player-1',
    raceId: 'race-1',
    tickets: 10,
    transactionId: 'tx-1',
  });

  beforeEach(() => {
    jest.clearAllMocks();

    mockRepositoryTx = {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    };

    repository = new RaffleTicketRepository({} as any, {} as any);

    // Override repositoryTx getter for test
    Object.defineProperty(repository, 'repositoryTx', {
      get: () => mockRepositoryTx,
    });
  });

  describe('create', () => {
    it('should create and return mapped entity', async () => {
      mockRepositoryTx.create.mockResolvedValue(dbEntity);

      const result = await repository.create(baseEntity);

      expect(mockRepositoryTx.create).toHaveBeenCalledWith({
        data: RaffleTicketMapper.toCreateEntity(baseEntity),
      });

      expect(result).toBeInstanceOf(RaffleTicket);
      expect(result.id).toBe('id-1');
    });
  });

  describe('get', () => {
    it('should return mapped entity if found', async () => {
      mockRepositoryTx.findFirst.mockResolvedValue(dbEntity);

      const result = await repository.get({
        id: 'id-1',
      } as Partial<RaffleTicket>);

      expect(mockRepositoryTx.findFirst).toHaveBeenCalledWith({
        where: RaffleTicketMapper.toWhereEntity({
          id: 'id-1',
        } as Partial<RaffleTicket>),
      });

      expect(result).toBeInstanceOf(RaffleTicket);
      expect(result!.id).toBe('id-1');
    });

    it('should return null if not found', async () => {
      mockRepositoryTx.findFirst.mockResolvedValue(null);

      const result = await repository.get({
        id: 'id-1',
      } as Partial<RaffleTicket>);

      expect(result).toBeNull();
    });
  });

  describe('getLatest', () => {
    it('should return latest record', async () => {
      mockRepositoryTx.findFirst.mockResolvedValue(dbEntity);

      const result = await repository.getLatest({
        playerId: 'p1',
      } as Partial<RaffleTicket>);

      expect(mockRepositoryTx.findFirst).toHaveBeenCalledWith({
        where: RaffleTicketMapper.toWhereEntity({
          playerId: 'p1',
        } as Partial<RaffleTicket>),
        orderBy: {
          created_at: 'desc',
        },
      });

      expect(result).toBeInstanceOf(RaffleTicket);
    });

    it('should return null if no record found', async () => {
      mockRepositoryTx.findFirst.mockResolvedValue(null);

      const result = await repository.getLatest({} as Partial<RaffleTicket>);

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update and return mapped entity', async () => {
      mockRepositoryTx.update.mockResolvedValue(dbEntity);

      const result = await repository.update({
        id: 'id-1',
        tickets: 20,
      } as Partial<RaffleTicket>);

      expect(mockRepositoryTx.update).toHaveBeenCalledWith({
        where: { id: 'id-1' },
        data: expect.objectContaining({
          tickets: 20,
          updated_at: expect.any(Date),
        }),
      });

      expect(result).toBeInstanceOf(RaffleTicket);
    });

    it('should throw if id is missing', async () => {
      await expect(
        repository.update({ tickets: 10 } as Partial<RaffleTicket>),
      ).rejects.toThrow('ID is required to update a RaffleTicket');
    });
  });
});
