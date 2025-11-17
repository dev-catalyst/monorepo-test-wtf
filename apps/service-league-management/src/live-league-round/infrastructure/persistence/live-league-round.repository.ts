import { BadRequestException, Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { ILiveLeagueRoundRepository } from '../../application/boundaries/live-league-round-repository.interface';
import { LiveLeagueRoundEntity } from '../../domain/entities/live-league-round.entity';
import { LiveLeagueRoundStatus } from '../../domain/enums/live-league-round-status.enum';
import { LiveLeagueRoundMapper } from './live-league-round.mapper';

@Injectable({ scope: Scope.REQUEST })
export class LiveLeagueRoundRepository
  extends PrismaRepository<'liveLeagueRound'>
  implements ILiveLeagueRoundRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'liveLeagueRound');
  }

  async get(
    args: Partial<LiveLeagueRoundEntity>,
  ): Promise<LiveLeagueRoundEntity | null> {
    const where = LiveLeagueRoundMapper.toWhereEntity(args);

    const round = await this.repositoryTx.findFirst({
      where,
      orderBy: { created_at: 'desc' },
    });

    if (!round) return null;
    return LiveLeagueRoundMapper.toDto(round);
  }

  async getActive(
    args: Partial<LiveLeagueRoundEntity>,
  ): Promise<LiveLeagueRoundEntity | null> {
    const where = LiveLeagueRoundMapper.toWhereEntity(args);

    const round = await this.repositoryTx.findFirst({
      where: {
        ...where,
      },
      orderBy: { created_at: 'desc' },
    });

    if (!round) return null;
    return LiveLeagueRoundMapper.toDto(round);
  }

  async create(args: LiveLeagueRoundEntity): Promise<LiveLeagueRoundEntity> {
    const data = LiveLeagueRoundMapper.toCreateEntity(args);
    const created = await this.repositoryTx.create({ data });
    return LiveLeagueRoundMapper.toDto(created);
  }

  async updateStatus(
    roundId: string,
    fromStatus: LiveLeagueRoundStatus,
    toStatus: LiveLeagueRoundStatus,
  ): Promise<{ id: string; status: LiveLeagueRoundStatus; updatedAt: Date }> {
    const result = await this.repositoryTx.updateMany({
      where: { id: roundId, status: fromStatus },
      data: { status: toStatus },
    });

    if (result.count === 0) {
      const current = await this.repositoryTx.findUnique({
        where: { id: roundId },
        select: { status: true },
      });

      if (!current) throw new BadRequestException('Round not found');

      throw new BadRequestException(
        `Invalid round state (status=${current.status}, expected=${fromStatus})`,
      );
    }

    const updated = await this.repositoryTx.findUniqueOrThrow({
      where: { id: roundId },
      select: { id: true, status: true, updated_at: true },
    });

    return {
      id: updated.id,
      status: updated.status as LiveLeagueRoundStatus,
      updatedAt: updated.updated_at,
    };
  }

  async findById(roundId: string): Promise<LiveLeagueRoundEntity | null> {
    const round = await this.repositoryTx.findUnique({
      where: { id: roundId },
    });

    if (!round) return null;
    return LiveLeagueRoundMapper.toDto(round);
  }

  async getPendingRounds(): Promise<LiveLeagueRoundEntity[]> {
    const rounds = await this.repositoryTx.findMany({
      where: { status: LiveLeagueRoundStatus.ACTIVE },
      orderBy: { created_at: 'asc' },
    });

    return rounds.map(LiveLeagueRoundMapper.toDto);
  }
}
