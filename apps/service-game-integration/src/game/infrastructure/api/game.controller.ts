import { Controller, Get, Query } from '@nestjs/common';

import { ListGamesQueryInput } from '../../application/queries/list-games.query';

@Controller('games')
export class GameController {
  @Get()
  listGames(@Query() query: ListGamesQueryInput): ListGamesQueryInput {
    console.log('ListGamesQueryInput:', query);
    return query;
  }
}
