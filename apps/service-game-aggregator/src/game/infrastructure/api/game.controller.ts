import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { AuditAction, ResourceType } from '@wtfstudios/common';

import { Audit } from '../../../audit/infrastructure/decorators/audit.decorator';
import { CommandToken, QueryToken } from '../../../common/di-tokens';
import { MerchantGuard } from '../../../common/infrastructure/guards/merchant.guard';
import { ShutdownGuard } from '../../../common/infrastructure/guards/shutdown.guard';
import {
  type IInitGameSessionCommand,
  InitGameCommandInput,
  InitGameCommandOutput,
} from '../../application/commands/init-game-session.command';
import {
  type IListGameSessionActivitiesQuery,
  ListGameSessionActivitiesQueryInput,
  ListGameSessionActivitiesQueryOutput,
} from '../../application/queries/list-game-session-activities.query';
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
    @Inject(QueryToken.LIST_GAME_SESSION_ACTIVITIES)
    private readonly _listGameSessionActivitiesQuery: IListGameSessionActivitiesQuery,
    @Inject(CommandToken.INIT_GAME_SESSION)
    private readonly _initGameCommand: IInitGameSessionCommand,
  ) {}

  @UseGuards(MerchantGuard)
  @Get()
  @Audit({
    action: AuditAction.GAME_LIST_VIEWED,
    resourceType: ResourceType.GAME,
  })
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
  @Audit({
    action: AuditAction.SESSION_CREATED,
    resourceType: ResourceType.SESSION,
  })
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

  @UseGuards(MerchantGuard)
  @Get('sessions/:sessionId/activities')
  @Audit({
    action: AuditAction.GAME_SESSION_ACTIVITIES_VIEWED,
    resourceType: ResourceType.SESSION,
    extractResourceId: (req) => req.params['sessionId'],
  })
  @ApiResponse({
    status: 200,
    description: 'Session activities audit trail',
    type: ListGameSessionActivitiesQueryOutput,
  })
  getSessionActivities(
    @Param('sessionId') sessionId: string,
    @Query() query: ListGameSessionActivitiesQueryInput,
  ): Promise<ListGameSessionActivitiesQueryOutput> {
    const options = {
      ...query.options,
      sessionId,
    };
    return this._listGameSessionActivitiesQuery.execute({
      ...query,
      options,
    });
  }
}
