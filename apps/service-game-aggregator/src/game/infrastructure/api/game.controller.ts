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
import { ShutdownGuard } from '../../../common/infrastructure/guards/shutdown.guard';
import {
  type IInitGameSessionCommand,
  InitGameCommandInput,
  InitGameCommandOutput,
} from '../../application/commands/init-game-session.command';
import {
  type IListGamesQuery,
  ListGamesQueryInput,
  ListGamesQueryOutput,
} from '../../application/queries/list-games.query';

@Controller('games')
export class GameController {
  constructor(
    @Inject(QueryToken.LIST_GAMES)
    private readonly _listGamesQuery: IListGamesQuery,
    @Inject(CommandToken.INIT_GAME_SESSION)
    private readonly _initGameCommand: IInitGameSessionCommand,
  ) {}

  @UseGuards(MerchantGuard)
  @Get()
  @ApiResponse({
    status: 200,
    description: 'List of games',
    type: ListGamesQueryOutput,
  })
  listGames(
    @Query() query: ListGamesQueryInput,
  ): Promise<ListGamesQueryOutput> {
    return this._listGamesQuery.execute(query);
  }

  @UseGuards(MerchantGuard, ShutdownGuard)
  @Post('init')
  @ApiResponse({
    status: 200,
    description: 'URL to access the initialized game',
    type: InitGameCommandOutput,
  })
  @ApiResponse({
    status: 503,
    description: 'Service unavailable during emergency shutdown',
  })
  initGame(
    @Body() input: InitGameCommandInput,
  ): Promise<InitGameCommandOutput> {
    return this._initGameCommand.execute(input);
  }
}
