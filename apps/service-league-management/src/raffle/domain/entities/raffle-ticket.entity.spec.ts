import { RaffleTicket } from './raffle-ticket.entity';

describe('RaffleTicket Entity', () => {
  it('should create a valid raffle ticket with required fields', () => {
    const ticket = new RaffleTicket({
      id: 'id-1',
      playerId: 'player-1',
      raceId: 'race-1',
      tickets: 10,
      transactionId: 'tx-1',
    });

    expect(ticket.id).toBe('id-1');
    expect(ticket.playerId).toBe('player-1');
    expect(ticket.raceId).toBe('race-1');
    expect(ticket.tickets).toBe(10);
    expect(ticket.status).toBe('pending');
    expect(ticket.transactionId).toBe('tx-1');
    expect(ticket.createdAt).toBeInstanceOf(Date);
    expect(ticket.updatedAt).toBeNull();
  });

  it('should accept optional fields', () => {
    const createdAt = new Date('2024-01-01');
    const updatedAt = new Date('2024-01-02');

    const ticket = new RaffleTicket({
      id: 'id-2',
      playerId: 'player-2',
      raceId: 'race-2',
      tickets: 5,
      status: 'sent',
      transactionId: 'tx-2',
      createdAt,
      updatedAt,
    });

    expect(ticket.status).toBe('sent');
    expect(ticket.createdAt).toBe(createdAt);
    expect(ticket.updatedAt).toBe(updatedAt);
  });

  it('should support all valid status values', () => {
    const statuses = ['pending', 'sent', 'failed'] as const;

    statuses.forEach((status) => {
      const ticket = new RaffleTicket({
        id: 'id',
        playerId: 'player',
        raceId: 'race',
        tickets: 1,
        status,
        transactionId: 'tx',
      });

      expect(ticket.status).toBe(status);
    });
  });

  it('should default status to pending when not provided', () => {
    const ticket = new RaffleTicket({
      id: 'id-3',
      playerId: 'player-3',
      raceId: 'race-3',
      tickets: 20,
      transactionId: 'tx-3',
    });

    expect(ticket.status).toBe('pending');
  });
});
