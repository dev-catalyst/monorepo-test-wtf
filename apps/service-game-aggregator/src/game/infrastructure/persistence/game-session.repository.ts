import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { IGameSessionRepository } from '../../application/boundaries/game-session-repository.interface';
import { GameSession } from '../../domain/entities/game-session.entity';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';
import { GameSessionMapper } from './game-session.mapper';

@Injectable({ scope: Scope.REQUEST })
export class GameSessionRepository
  extends PrismaRepository<'gameSession'>
  implements IGameSessionRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'gameSession');
  }

  async create(args: GameSession): Promise<GameSession> {
    const data = GameSessionMapper.toCreateEntity(args);

    const gameSession = await this.repositoryTx.create({
      data,
    });

    return GameSessionMapper.toDto(gameSession);
  }

  async get(args: Partial<GameSession>): Promise<GameSession | null> {
    const where = GameSessionMapper.toWhereEntity(args);

    const gameSession = await this.repositoryTx.findFirst({
      where,
    });

    if (!gameSession) {
      return null;
    }

    return GameSessionMapper.toDto(gameSession);
  }

  async findByIds(gameSessionIds: string[]): Promise<GameSession[]> {
    if (gameSessionIds.length === 0) {
      return [];
    }

    const gameSessions = await this.repositoryTx.findMany({
      where: {
        id: { in: gameSessionIds },
      },
    });

    return gameSessions.map((session) => GameSessionMapper.toDto(session));
  }

  async findByMerchantId(merchantId: string): Promise<GameSession[]> {
    const gameSessions = await this.repositoryTx.findMany({
      where: { merchant_id: merchantId },
    });

    return gameSessions.map((session) => GameSessionMapper.toDto(session));
  }

  async updateStatus(
    gameSessionId: string,
    status: GameSessionStatus,
  ): Promise<GameSession> {
    const gameSession = await this.repositoryTx.update({
      where: { id: gameSessionId },
      data: { status },
    });

    return GameSessionMapper.toDto(gameSession);
  }

  async updateStatusIfNot(
    gameSessionId: string,
    newStatus: GameSessionStatus,
  ): Promise<GameSession | null> {
    const result = await this.repositoryTx.updateMany({
      where: { id: gameSessionId, status: { not: newStatus } },
      data: { status: newStatus },
    });

    if (result.count === 0) {
      return null;
    }

    return this.get({ gameSessionId });
  }

  async countActiveSessions(
    playerId: string,
    merchantId: string,
  ): Promise<number> {
    return this.repositoryTx.count({
      where: {
        player_id: playerId,
        merchant_id: merchantId,
        status: {
          in: [GameSessionStatus.INITIATED, GameSessionStatus.ACTIVE],
        },
      },
    });
  }

  async closeAllPlayerSessions(
    playerId: string,
    merchantId: string,
  ): Promise<number> {
    const result = await this.repositoryTx.updateMany({
      where: {
        player_id: playerId,
        merchant_id: merchantId,
        status: {
          in: [GameSessionStatus.INITIATED, GameSessionStatus.ACTIVE],
        },
      },
      data: {
        status: GameSessionStatus.CLOSED,
      },
    });

    return result.count;
  }
}
