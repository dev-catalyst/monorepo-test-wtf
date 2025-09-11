import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import { MerchantGuard } from '../../../common/infrastructure/guards/merchant.guard';
import {
  InitGameCommandInput,
  InitGameCommandOutput,
  InitGameSessionCommand,
} from '../../application/commands/init-game-session.command';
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
    @Inject(CommandToken.INIT_GAME_SESSION)
    private readonly _initGameCommand: InitGameSessionCommand,
  ) {}

  @UseGuards(MerchantGuard)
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

  @UseGuards(MerchantGuard)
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
