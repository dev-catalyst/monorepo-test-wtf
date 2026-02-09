import { Inject, Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { DbContextToken } from '../../../common/di-tokens';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import type { IShutdownRepository } from '../boundaries/shutdown-repository.interface';

export class GetShutdownHistoryQueryInput {
  level?: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  isActive?: boolean;
}

export interface IGetShutdownHistoryQuery {
  execute(input: GetShutdownHistoryQueryInput): Promise<ShutdownState[]>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetShutdownHistoryQuery
  extends Query<GetShutdownHistoryQueryInput, ShutdownState[]>
  implements IGetShutdownHistoryQuery
{
  constructor(
    @Inject(DbContextToken.SHUTDOWN_REPOSITORY)
    private readonly _shutdownRepository: IShutdownRepository,
  ) {
    super();
  }

  protected async implementation(): Promise<ShutdownState[]> {
    return this._shutdownRepository.findHistory(this._input);
  }
}
