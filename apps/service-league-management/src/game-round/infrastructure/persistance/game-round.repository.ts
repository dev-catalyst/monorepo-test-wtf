import { BadRequestException, Injectable, Scope } from '@nestjs/common';

import { Decimal } from '@prisma/client/runtime/client';

import { Prisma } from '@wtfstudios/db-client-league-management';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type {
  GameResultUpdateData,
  GameRoundInfo,
  GameRoundUpdateResult,
  IGameRoundRepository,
} from '../../application/boundaries/game-round-repository.interface';
import { GameRound } from '../../domain/entities/game-round.entity';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';
import { GameRoundMapper } from './game-round.mapper';

@Injectable({ scope: Scope.REQUEST })
export class GameRoundRepository
  extends PrismaRepository<'gameRound'>
  implements IGameRoundRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'gameRound');
  }

  async get(args: Partial<GameRound>): Promise<GameRound | null> {
    const where = GameRoundMapper.toWhereEntity(args);

    const gameRound = await this.repositoryTx.findFirst({
      where,
      orderBy: { created_at: 'desc' },
    });

    if (!gameRound) {
      return null;
    }

    return GameRoundMapper.toDto(gameRound);
  }

  async getActive(args: Partial<GameRound>): Promise<GameRound | null> {
    const where = GameRoundMapper.toWhereEntity(args);

    const gameRound = await this.repositoryTx.findFirst({
      where: {
        ...where,
        status: { in: [GameRoundStatus.CREATED, GameRoundStatus.STARTED] },
      },
      orderBy: { created_at: 'desc' },
    });

    if (!gameRound) {
      return null;
    }

    return GameRoundMapper.toDto(gameRound);
  }

  async create(args: GameRound): Promise<GameRound> {
    const data = GameRoundMapper.toCreateEntity(args);

    const gameRound = await this.repositoryTx.create({ data });

    return GameRoundMapper.toDto(gameRound);
  }

  async getLastGameResult<T = unknown>(
    merchantId: string,
    gameId: string,
    userId: string,
  ): Promise<T | null> {
    const lastSettledRound = await this.repositoryTx.findFirst({
      where: {
        merchant_id: merchantId,
        game_id: gameId,
        player_id: userId,
        status: { in: [GameRoundStatus.COMPLETED] },
      },
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        result_meta: true,
      },
    });

    if (lastSettledRound?.result_meta) {
      try {
        return typeof lastSettledRound.result_meta === 'string'
          ? (JSON.parse(lastSettledRound.result_meta) as T)
          : (lastSettledRound.result_meta as T);
      } catch {
        // Failed to parse, return null
      }
    }
    return null;
  }

  async updateStatus(
    roundId: string,
    fromStatus: GameRoundStatus,
    toStatus: GameRoundStatus,
  ): Promise<GameRoundUpdateResult> {
    // Update status only if currently in fromStatus
    const result = await this.repositoryTx.updateMany({
      where: {
        id: roundId,
        status: fromStatus,
      },
      data: {
        status: toStatus,
      },
    });

    // If no rows were updated, check why
    if (result.count === 0) {
      const current = await this.repositoryTx.findUnique({
        where: { id: roundId },
        select: { status: true },
      });

      if (!current) {
        throw new BadRequestException('Round not found');
      }

      throw new BadRequestException(
        `Invalid round state (status=${current.status}, expected=${fromStatus})`,
      );
    }

    // Fetch the updated round to return
    const updated = await this.repositoryTx.findUniqueOrThrow({
      where: { id: roundId },
      select: {
        id: true,
        status: true,
        updated_at: true,
      },
    });

    return {
      id: updated.id,
      status: updated.status as GameRoundStatus,
      updatedAt: updated.updated_at,
    };
  }

  async findById(roundId: string): Promise<GameRoundInfo | null> {
    const round = await this.repositoryTx.findUnique({
      where: { id: roundId },
      select: {
        id: true,
        merchant_id: true,
        game_id: true,
        player_id: true,
        session_id: true,
        status: true,
        bet_amount: true,
        result_meta: true,
      },
    });

    if (!round) {
      return null;
    }

    return {
      id: round.id,
      merchantId: round.merchant_id,
      gameId: round.game_id,
      userId: round.player_id,
      sessionId: round.session_id,
      status: round.status as GameRoundStatus,
      betAmount: Number(round.bet_amount),
      resultMeta: round.result_meta,
    };
  }

  async updateGameResult(
    roundId: string,
    fromStatus: GameRoundStatus,
    toStatus: GameRoundStatus,
    data: GameResultUpdateData,
  ): Promise<GameRoundUpdateResult> {
    // Update game round with results
    const result = await this.repositoryTx.updateMany({
      where: {
        id: roundId,
        status: fromStatus,
      },
      data: {
        status: toStatus,
        win_amount: new Decimal(data.winLoss),
        jackpot_amount: new Decimal(data.jpWon),
        result_meta: data.resultMeta as Prisma.JsonObject,
      },
    });

    // If no rows were updated, check why
    if (result.count === 0) {
      const current = await this.repositoryTx.findUnique({
        where: { id: roundId },
        select: { status: true },
      });

      if (!current) {
        throw new BadRequestException('Round not found');
      }

      throw new BadRequestException(
        `Invalid round state (status=${current.status}, expected=${fromStatus})`,
      );
    }

    // Fetch the updated round to return
    const updated = await this.repositoryTx.findUniqueOrThrow({
      where: { id: roundId },
      select: {
        id: true,
        status: true,
        updated_at: true,
      },
    });

    return {
      id: updated.id,
      status: updated.status as GameRoundStatus,
      updatedAt: updated.updated_at,
    };
  }
}
