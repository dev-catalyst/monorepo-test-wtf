import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { IMerchantGameRepository } from '../../application/boundaries/merchant-game-repository.interface';
import { MerchantGame } from '../../domain/entities/merchant-game.entity';
import { MerchantGameMapper } from './merchant-game.mapper';

@Injectable({ scope: Scope.REQUEST })
export class MerchantGameRepository
  extends PrismaRepository<'merchantGame'>
  implements IMerchantGameRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _tx: TransactionContext,
  ) {
    super(_client, _tx, 'merchantGame');
  }

  async get(merchantId: string, gameId: string): Promise<MerchantGame | null> {
    const entity = await this.repositoryTx.findUnique({
      where: {
        merchant_id_game_id: {
          merchant_id: merchantId,
          game_id: gameId,
        },
      },
    });

    return entity ? MerchantGameMapper.toDto(entity) : null;
  }

  async upsert(config: MerchantGame): Promise<MerchantGame | null> {
    const data = MerchantGameMapper.toPersistence(config);

    const entity = await this.repositoryTx.upsert({
      where: {
        merchant_id_game_id: {
          merchant_id: config.merchantId,
          game_id: config.gameId,
        },
      },
      create: data,
      update: {
        min_bet: data.min_bet,
        max_bet: data.max_bet,
        bet_limits: data.bet_limits,
        is_enabled: data.is_enabled,
      },
    });
    return entity ? MerchantGameMapper.toDto(entity) : null;
  }
}
