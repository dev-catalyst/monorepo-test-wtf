import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import {
  PaginationQueryInput,
  PaginationQueryOutput,
  Query,
} from '../../../common/application/query.interface';
import { GameSessionActivity } from '../../domain/entities/game-session-activity.entity';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';

export class ListGameSessionActivitiesQueryInput extends PaginationQueryInput<GameSessionActivity> {}

export class ListGameSessionActivitiesQueryOutput extends PaginationQueryOutput<{
  id: string;
  session_id: string;
  activity: GameSessionActivityType;
  details?: Record<string, unknown>;
}> {
  @ApiProperty({
    description: 'List of game session activities',
  })
  declare items: {
    id: string;
    session_id: string;
    activity: GameSessionActivityType;
    details?: Record<string, unknown>;
  }[];
}

export interface IListGameSessionActivitiesQuery {
  execute(
    args: ListGameSessionActivitiesQueryInput,
  ): Promise<ListGameSessionActivitiesQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class ListGameSessionActivitiesQuery
  extends Query<
    ListGameSessionActivitiesQueryInput,
    ListGameSessionActivitiesQueryOutput
  >
  implements IListGameSessionActivitiesQuery
{
  constructor() {
    super();
  }

  protected async implementation(): Promise<ListGameSessionActivitiesQueryOutput> {
    const { page = 1, pageSize = 50, options } = this._input;

    const [items, total] = await Promise.all([
      this._dbContext.gameSessionActivityRepository.list({
        page,
        pageSize,
        options,
      }),
      this._dbContext.gameSessionActivityRepository.count({
        page,
        pageSize,
        options,
      }),
    ]);

    return {
      items: items.map((item) => {
        return {
          id: item.gameSessionActivityId,
          session_id: item.sessionId,
          activity: item.activity,
          details: item.details,
        };
      }),
      total,
      page,
      pageSize,
    };
  }
}
