import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import { CheckShutdown } from '../../../common/infrastructure/decorators/check-shutdown.decorator';
import { RateLimit } from '../../../common/infrastructure/decorators/rate-limit.decorator';
import { ValidateSessionHash } from '../../../common/infrastructure/decorators/validate-session-hash.decorator';
import {
  BetEventCommandInput,
  BetEventCommandOutput,
  type IBetEventCommand,
} from '../../application/commands/bet-event.command';
import {
  EndRoundCommandInput,
  EndRoundCommandOutput,
  type IEndRoundCommand,
} from '../../application/commands/end-round.command';
import {
  type IPlayBetCommand,
  PlayBetCommandInput,
  PlayBetCommandOutput,
} from '../../application/commands/play-bet.command';
import {
  AuthenticateSessionQueryInput,
  AuthenticateSessionQueryOutput,
  type IAuthenticateSessionQuery,
} from '../../application/queries/authenticate-session.query';
import {
  GetBalanceQueryInput,
  GetBalanceQueryOutput,
  type IGetBalanceQuery,
} from '../../application/queries/balance.query';

@ApiTags('wallet')
@Controller('wallet')
export class WalletController {
  constructor(
    @Inject(QueryToken.AUTHENTICATE_SESSION)
    private readonly _authenticateSessionQuery: IAuthenticateSessionQuery,
    @Inject(QueryToken.GET_BALANCE)
    private readonly _getBalanceQuery: IGetBalanceQuery,
    @Inject(CommandToken.PLAY_BET)
    private readonly _playBetCommand: IPlayBetCommand,
    @Inject(CommandToken.END_ROUND)
    private readonly _endRoundCommand: IEndRoundCommand,
    @Inject(CommandToken.BET_EVENT)
    private readonly _betEventCommand: IBetEventCommand,
  ) {}

  @Post('authenticate')
  @RateLimit({ useIp: true })
  @ValidateSessionHash()
  @ApiOperation({
    summary: 'Authenticate game session',
    description:
      'Validates a session hash and returns session details if valid',
  })
  @ApiResponse({
    status: 200,
    description: 'Session authentication result with session details',
    type: AuthenticateSessionQueryOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid session hash or session data',
  })
  @ApiResponse({
    status: 404,
    description: 'Game session not found',
  })
  authenticate(
    @Body() input: AuthenticateSessionQueryInput,
  ): Promise<AuthenticateSessionQueryOutput> {
    return this._authenticateSessionQuery.execute(input);
  }

  @Get('balance')
  @ValidateSessionHash()
  @ApiOperation({
    summary: 'Get player balance',
    description:
      'Retrieves the current balance for the authenticated game session',
  })
  @ApiResponse({
    status: 200,
    description: 'Balance retrieved successfully',
    type: GetBalanceQueryOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid session',
  })
  @ApiResponse({
    status: 500,
    description: 'Server error during balance retrieval',
  })
  balance(
    @Query() input: GetBalanceQueryInput,
  ): Promise<GetBalanceQueryOutput> {
    return this._getBalanceQuery.execute(input);
  }

  @Post('play')
  @RateLimit()
  @ValidateSessionHash()
  @CheckShutdown()
  @ApiOperation({
    summary: 'Place a bet in the game',
    description:
      'Places a bet for the authenticated game session and returns the updated balance',
  })
  @ApiResponse({
    status: 200,
    description: 'Bet placed successfully with updated balance',
    type: PlayBetCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid bet amount or session',
  })
  @ApiResponse({
    status: 500,
    description: 'Server error during bet processing',
  })
  play(@Body() input: PlayBetCommandInput): Promise<PlayBetCommandOutput> {
    return this._playBetCommand.execute(input);
  }

  @Post('end-round')
  @RateLimit()
  @ValidateSessionHash()
  @ApiOperation({
    summary: 'End a game round with event',
    description:
      'Completes a game round with WIN action and returns the updated balance',
  })
  @ApiResponse({
    status: 200,
    description: 'Round ended successfully with event data',
    type: EndRoundCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid event type or session',
  })
  @ApiResponse({
    status: 500,
    description: 'Server error during round completion',
  })
  endRound(
    @Body() input: EndRoundCommandInput,
  ): Promise<EndRoundCommandOutput> {
    return this._endRoundCommand.execute(input);
  }

  @Post('event')
  @RateLimit()
  @ValidateSessionHash()
  @CheckShutdown()
  @ApiOperation({
    summary: 'Track a game event during a round',
    description:
      'Records a game event (e.g., SPIN_START) during an active round',
  })
  @ApiResponse({
    status: 201,
    description: 'Event tracked successfully',
    type: BetEventCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid event type or session',
  })
  @ApiResponse({
    status: 404,
    description: 'Round not found',
  })
  trackEvent(
    @Body() input: BetEventCommandInput,
  ): Promise<BetEventCommandOutput> {
    return this._betEventCommand.execute(input);
  }
}
