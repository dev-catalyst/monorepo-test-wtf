import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { IPrizePoolRepository } from '../../application/boundaries/prize-pool-repository.interface';
import { PrizePool } from '../../domain/entities/prize-pool.entity';
import { PrizePoolMapper } from './prize-pool.mapper';

@Injectable({ scope: Scope.REQUEST })
export class PrizePoolRepository
  extends PrismaRepository<'prizePool'>
  implements IPrizePoolRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'prizePool');
  }

  async get(args: Partial<PrizePool>): Promise<PrizePool | null> {
    const where = PrizePoolMapper.toWhereEntity(args);

    const prize = await this.repositoryTx.findFirst({
      where,
      orderBy: { created_at: 'desc' },
    });

    if (!prize) {
      return null;
    }

    return PrizePoolMapper.toDto(prize);
  }

  // async findByMerchantAndGame(
  //   merchantId: string,
  //   gameId: string,
  // ): Promise<PrizePool | null> {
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
  //       prize_value: true,
  //       seed_multiplier: true,
  //     },
  //   });
  //
  //   return row ? PrizePoolMapper.toDto(row) : null;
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
  //   // Guard: Prize pool is only allowed when active
  //   if (!pool.active) {
  //     return;
  //   }
  //
  //   const zero = new Decimal(0);
  //   const spaceLeft = pool.prize_limit.sub(pool.prize_value);
  //   const seedAmount = pool.seed_multiplier.mul(amount);
  //
  //   const toPrize = Decimal.max(zero, Decimal.min(spaceLeft, seedAmount));
  //   const overflow = Decimal.max(zero, seedAmount.sub(toPrize));
  //
  //   await this.repositoryTx.update({
  //     where: { id: pool.id },
  //     data: {
  //       prize_value: pool.prize_value.add(toPrize),
  //       reserved_value: pool.reserved_value.add(overflow),
  //     },
  //   });
  //
  //   return seedAmount.toNumber();
  // }
}
