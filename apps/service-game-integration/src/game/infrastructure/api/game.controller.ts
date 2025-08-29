import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import {
  InitGameCommand,
  InitGameCommandInput,
  InitGameCommandOutput,
} from '../../application/commands/init-game.command';
import {
  ListGamesQuery,
  ListGamesQueryInput,
  ListGamesQueryOutput,
} from '../../application/queries/list-games.query';

@Controller('games')
export class GameController {
  constructor(
    @Inject(QueryToken.LIST_GAMES)
    private readonly _listGamesQuery: ListGamesQuery,
    @Inject(CommandToken.INIT_GAME)
    private readonly _initGameCommand: InitGameCommand,
  ) {}

  @Get()
  @ApiResponse({
    status: 200,
    description: 'List of games',
    type: ListGamesQueryOutput,
  })
  async listGames(
    @Query() query: ListGamesQueryInput,
  ): Promise<ListGamesQueryOutput> {
    return await this._listGamesQuery.execute(query);
  }

  @Post('init')
  @ApiResponse({
    status: 200,
    description: 'URL to access the initialized game',
    type: InitGameCommandOutput,
  })
  async initGame(
    @Body() input: InitGameCommandInput,
  ): Promise<InitGameCommandOutput> {
    return await this._initGameCommand.execute(input);
  }
}
