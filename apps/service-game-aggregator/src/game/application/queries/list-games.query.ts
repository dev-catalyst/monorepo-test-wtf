import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import {
  PaginationQueryInput,
  PaginationQueryOutput,
  Query,
} from '../../../common/application/query.interface';

export class ListGamesQueryInput extends PaginationQueryInput {}

export class ListGamesQueryOutput extends PaginationQueryOutput<{
  id: string;
  name: string;
  image: string;
  type: string;
  currencies: string[];
}> {
  @ApiProperty({
    description: 'List of games',
  })
  declare items: {
    id: string;
    name: string;
    image: string;
    type: string;
    currencies: string[];
  }[];
}

export interface IListGamesQuery {
  execute(args: ListGamesQueryInput): Promise<ListGamesQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class ListGamesQuery
  extends Query<ListGamesQueryInput, ListGamesQueryOutput>
  implements IListGamesQuery
{
  protected async implementation(): Promise<ListGamesQueryOutput> {
    const { page, pageSize } = this._input;

    const [items, total] = await Promise.all([
      this._dbContext.gameRepository.list({ page, pageSize }),
      this._dbContext.gameRepository.count({ page, pageSize }),
    ]);

    return {
      items: items.map((item) => {
        return {
          id: item.gameId,
          name: item.name,
          image: item.image,
          type: item.type,
          currencies: item.currencies,
          minBet: item.minBet,
          maxBet: item.maxBet,
          betLimits: item.betLimits,
        };
      }),
      total,
      page: page || 1,
      pageSize: pageSize || 10,
    };
  }
}
