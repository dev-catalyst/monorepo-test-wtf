import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IRaffleTicketRepository } from '../../application/boundaries/raffle-ticket-repository.interface';
import { RaffleTicket } from '../../domain/entities/raffle-ticket.entity';
import { RaffleTicketMapper } from './raffle-ticket.mapper';

@Injectable({ scope: Scope.REQUEST })
export class RaffleTicketRepository
  extends PrismaRepository<'raffleTicket'>
  implements IRaffleTicketRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'raffleTicket');
  }

  async create(args: RaffleTicket): Promise<RaffleTicket> {
    const data = RaffleTicketMapper.toCreateEntity(args);

    const ticket = await this.repositoryTx.create({
      data,
    });

    return RaffleTicketMapper.toDto(ticket);
  }

  async get(args: Partial<RaffleTicket>): Promise<RaffleTicket | null> {
    const where = RaffleTicketMapper.toWhereEntity(args);

    const ticket = await this.repositoryTx.findFirst({
      where,
    });

    if (!ticket) return null;

    return RaffleTicketMapper.toDto(ticket);
  }

  async getLatest(args: Partial<RaffleTicket>): Promise<RaffleTicket | null> {
    const where = RaffleTicketMapper.toWhereEntity(args);

    const ticket = await this.repositoryTx.findFirst({
      where,
      orderBy: {
        created_at: 'desc',
      },
    });

    if (!ticket) return null;

    return RaffleTicketMapper.toDto(ticket);
  }

  async update(args: Partial<RaffleTicket>): Promise<RaffleTicket> {
    if (!args.id) {
      throw new Error('ID is required to update a RaffleTicket');
    }

    const data = RaffleTicketMapper.toUpdateEntity(args);

    const ticket = await this.repositoryTx.update({
      where: { id: args.id },
      data,
    });

    return RaffleTicketMapper.toDto(ticket);
  }
}
