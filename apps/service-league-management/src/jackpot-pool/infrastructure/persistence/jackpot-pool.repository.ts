import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { IJackpotPoolRepository } from '../../application/boundaries/jackpot-pool-repository.interface';
import { JackpotPool } from '../../domain/entities/jackpot-pool.entity';
import { JackpotPoolMapper } from './jackpot-pool.mapper';

@Injectable({ scope: Scope.REQUEST })
export class JackpotPoolRepository
  extends PrismaRepository<'jackpotPool'>
  implements IJackpotPoolRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'jackpotPool');
  }

  async get(args: Partial<JackpotPool>): Promise<JackpotPool | null> {
    const where = JackpotPoolMapper.toWhereEntity(args);

    const row = await this.repositoryTx.findFirst({
      where,
      orderBy: { created_at: 'desc' },
    });

    return row ? JackpotPoolMapper.toDto(row) : null;
  }

  // async findByMerchantAndGame(
  //   merchantId: string,
  //   gameId: string,
  // ): Promise<JackpotPool | null> {
  //   const row = await this.repositoryTx.findUnique({
  //     where: {
  //       merchant_id_game_id: {
  //         merchant_id: merchantId,
  //         game_id: gameId,
  //       },
  //     },
  //     select: {
  //       id: true,
  //       merchant_id: true,
  //       game_id: true,
  //       currency_code: true,
  //       jackpot_value: true,
  //       seed_multiplier: true,
  //     },
  //   });
  //
  //   return row ? JackpotPoolMapper.toDto(row) : null;
  // }

  // async incrementPool(
  //   merchantId: string,
  //   gameId: string,
  //   betAmount: number,
  // ): Promise<number | undefined> {
  //   const amount = new Decimal(betAmount);
  //   if (amount.lte(0)) return;
  //
  //   const pool = await this.repositoryTx.findUniqueOrThrow({
  //     where: {
  //       merchant_id_game_id: {
  //         merchant_id: merchantId,
  //         game_id: gameId,
  //       },
  //     },
  //   });
  //
  //   // Guard: Jackpot seed is only allowed when active
  //   if (!pool.active) {
  //     return;
  //   }
  //
  //   const zero = new Decimal(0);
  //   const spaceLeft = pool.jackpot_limit.sub(pool.jackpot_value);
  //   const seedAmount = pool.seed_multiplier.mul(amount);
  //
  //   const toJackpot = Decimal.max(zero, Decimal.min(spaceLeft, seedAmount));
  //   const overflow = Decimal.max(zero, seedAmount.sub(toJackpot));
  //
  //   await this.repositoryTx.update({
  //     where: { id: pool.id },
  //     data: {
  //       jackpot_value: pool.jackpot_value.add(toJackpot),
  //       reserved_value: pool.reserved_value.add(overflow),
  //     },
  //   });
  //
  //   return seedAmount.toNumber();
  // }
}
