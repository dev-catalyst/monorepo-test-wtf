import { RaffleTicket as RaffleTicketEntity } from '@wtfstudios/db-client-league-management';

import {
  RaffleTicket,
  type RaffleTicketStatus,
} from '../../domain/entities/raffle-ticket.entity';

export class RaffleTicketMapper {
  static toCreateEntity(entity: RaffleTicket) {
    return {
      id: entity.id,
      player_id: entity.playerId,
      race_id: entity.raceId,
      tickets: entity.tickets,
      status: entity.status,
      transaction_id: entity.transactionId,
      created_at: entity.createdAt,
    };
  }

  static toUpdateEntity(dto: Partial<RaffleTicket>) {
    const { playerId, raceId, tickets, status, transactionId } = dto;

    return {
      ...(playerId && { player_id: playerId }),
      ...(raceId && { race_id: raceId }),
      ...(tickets !== undefined && { tickets }),
      ...(status && { status }),
      ...(transactionId && { transaction_id: transactionId }),
      updated_at: new Date(),
    };
  }

  static toWhereEntity(dto: Partial<RaffleTicket>) {
    const { id, playerId, raceId, transactionId, status } = dto;

    return {
      ...(id && { id }),
      ...(playerId && { player_id: playerId }),
      ...(raceId && { race_id: raceId }),
      ...(transactionId && { transaction_id: transactionId }),
      ...(status && { status }),
    };
  }

  static toDto(db: RaffleTicketEntity): RaffleTicket {
    return new RaffleTicket({
      id: db.id,
      playerId: db.player_id,
      raceId: db.race_id,
      tickets: db.tickets,
      status: db.status as RaffleTicketStatus,
      transactionId: db.transaction_id,
      createdAt: db.created_at,
      updatedAt: db.updated_at,
    });
  }
}
