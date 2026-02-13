import { Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

export class GetActiveShutdownsQueryOutput {
  shutdownId!: string;
  level!: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  isActive!: boolean;
  reason!: string;
}

export interface IGetActiveShutdownsQuery {
  execute(input: void): Promise<GetActiveShutdownsQueryOutput[]>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetActiveShutdownsQuery
  extends Query<void, GetActiveShutdownsQueryOutput[]>
  implements IGetActiveShutdownsQuery
{
  constructor() {
    super();
  }

  protected async implementation(): Promise<GetActiveShutdownsQueryOutput[]> {
    const shutdowns = await this._dbContext.shutdownRepository.findAllActive();
    return shutdowns.map((s) => ({
      shutdownId: s.shutdownId,
      level: s.level,
      gameId: s.gameId,
      merchantId: s.merchantId,
      isActive: s.isActive,
      reason: s.reason,
    }));
  }
}
