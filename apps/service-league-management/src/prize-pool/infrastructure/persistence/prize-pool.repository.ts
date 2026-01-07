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

    const row = await this.repositoryTx.findFirst({
      where,
      orderBy: { created_at: 'desc' },
    });

    return row ? PrizePoolMapper.toDto(row) : null;
  }

  async findByMerchantAndGame(
    merchantId: string,
    gameId: string,
  ): Promise<PrizePool | null> {
    const row = await this.repositoryTx.findFirst({
      where: {
        merchant_id: merchantId,
        game_id: gameId,
      },
    });

    if (!row) {
      const created = await this.repositoryTx.create({
        data: {
          merchant_id: merchantId,
          game_id: gameId,
        },
      });
      return PrizePoolMapper.toDto(created);
    }

    return row ? PrizePoolMapper.toDto(row) : null;
  }

  async incrementPool(
    merchantId: string,
    gameId: string,
    betAmount: number,
  ): Promise<number> {
    const amount = new Decimal(betAmount);
    if (amount.lte(0)) return 0;

    const pool = await this.repositoryTx.findFirst({
      where: {
        merchant_id: merchantId,
        game_id: gameId,
      },
    });

    // Guard: Prize pool is only allowed when it exists and active
    if (!pool?.is_active) {
      return 0;
    }

    const zero = new Decimal(0);
    const balance = new Decimal(pool.balance);
    const maxValue = new Decimal(pool.max_value || 1000);
    const reservedValue = new Decimal(pool.reserved_value || 0);
    const seedMultiplier = new Decimal(pool.seed_multiplier || 0.1);

    const spaceLeft = maxValue.sub(balance);
    const seedAmount = seedMultiplier.mul(amount);

    const toPrize = Decimal.max(zero, Decimal.min(spaceLeft, seedAmount));
    const overflow = Decimal.max(zero, seedAmount.sub(toPrize));

    await this.repositoryTx.update({
      where: { id: pool.id },
      data: {
        balance: balance.add(toPrize),
        reserved_value: reservedValue.add(overflow),
      },
    });

    return seedAmount.toNumber();
  }
}
