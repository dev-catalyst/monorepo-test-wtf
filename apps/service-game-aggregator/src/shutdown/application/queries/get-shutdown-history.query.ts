import { Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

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
  constructor() {
    super();
  }

  protected async implementation(): Promise<ShutdownState[]> {
    return this._dbContext.shutdownRepository.findHistory(this._input);
  }
}
