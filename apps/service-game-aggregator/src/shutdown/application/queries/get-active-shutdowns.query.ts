import { Inject, Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { DbContextToken } from '../../../common/di-tokens';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import type { IShutdownRepository } from '../boundaries/shutdown-repository.interface';

export interface IGetActiveShutdownsQuery {
  execute(input: void): Promise<ShutdownState[]>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetActiveShutdownsQuery
  extends Query<void, ShutdownState[]>
  implements IGetActiveShutdownsQuery
{
  constructor(
    @Inject(DbContextToken.SHUTDOWN_REPOSITORY)
    private readonly _shutdownRepository: IShutdownRepository,
  ) {
    super();
  }

  protected async implementation(): Promise<ShutdownState[]> {
    return this._shutdownRepository.findAllActive();
  }
}
