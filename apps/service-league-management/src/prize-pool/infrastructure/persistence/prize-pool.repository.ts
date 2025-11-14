import { Injectable, Scope } from '@nestjs/common';

import { Decimal } from '@prisma/client/runtime/library';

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

  async incrementPool(
    merchantId: string,
    gameId: string,
    betAmount: number,
  ): Promise<number> {
    const amount = new Decimal(betAmount);
    if (amount.lte(0)) return undefined;

    const pool = await this.repositoryTx.findFirst({
      where: {
        merchant_id: merchantId,
        game_id: gameId,
      },
    });

    // Guard: Prize pool is only allowed when it exists and active
    if (!pool || !pool.is_active) {
      return 0;
    }

    const zero = new Decimal(0);
    const spaceLeft = pool.max_value.sub(pool.balance);
    const seedAmount = pool.seed_multiplier.mul(amount);

    const toPrize = Decimal.max(zero, Decimal.min(spaceLeft, seedAmount));
    const overflow = Decimal.max(zero, seedAmount.sub(toPrize));

    await this.repositoryTx.update({
      where: { id: pool.id },
      data: {
        balance: pool.balance.add(toPrize),
        reserved_value: pool.reserved_value.add(overflow),
      },
    });

    return seedAmount.toNumber();
  }
}
