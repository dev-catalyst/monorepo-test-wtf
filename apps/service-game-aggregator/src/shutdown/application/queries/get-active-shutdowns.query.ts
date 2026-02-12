import { Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';

export interface IGetActiveShutdownsQuery {
  execute(input: void): Promise<ShutdownState[]>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetActiveShutdownsQuery
  extends Query<void, ShutdownState[]>
  implements IGetActiveShutdownsQuery
{
  constructor() {
    super();
  }

  protected async implementation(): Promise<ShutdownState[]> {
    return this._dbContext.shutdownRepository.findAllActive();
  }
}
