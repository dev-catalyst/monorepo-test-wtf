import { Injectable, Scope } from '@nestjs/common';

import { Decimal } from '@prisma/client/runtime/client';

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

  async findByMerchantAndGame(
    merchantId: string,
    gameId: string,
  ): Promise<JackpotPool | null> {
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
      return JackpotPoolMapper.toDto(created);
    }

    return row ? JackpotPoolMapper.toDto(row) : null;
  }

  async incrementPool(
    merchantId: string,
    gameId: string,
    betAmount: number,
  ): Promise<number> {
    // Validate input parameters
    if (!betAmount || Number.isNaN(betAmount)) return 0;

    const amount = new Decimal(betAmount);
    if (amount.lte(0)) return 0;

    const pool = await this.findByMerchantAndGame(merchantId, gameId);

    if (!pool?.isActive) {
      return 0;
    }

    const zero = new Decimal(0);
    const balance = new Decimal(pool.balance);
    const maxValue = new Decimal(pool.maxValue);
    const reservedValue = new Decimal(pool.reservedValue);
    const seedMultiplier = new Decimal(pool.seedMultiplier);
    const spaceLeft = maxValue.sub(balance);
    const seedAmount = seedMultiplier.mul(amount);
    const toJackpot = Decimal.max(zero, Decimal.min(spaceLeft, seedAmount));
    const overflow = Decimal.max(zero, seedAmount.sub(toJackpot));

    await this.repositoryTx.update({
      where: { id: pool.jackpotPoolId },
      data: {
        balance: balance.add(toJackpot),
        reserved_value: reservedValue.add(overflow),
      },
    });

    return seedAmount.toNumber();
  }
}
