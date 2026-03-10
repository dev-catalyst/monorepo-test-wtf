import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import { RateLimit } from '../../../common/infrastructure/decorators/rate-limit.decorator';
import { ValidateSessionHash } from '../../../common/infrastructure/decorators/validate-session-hash.decorator';
import {
  type IRotateSeedCommand,
  RotateSeedCommandInput,
  RotateSeedCommandOutput,
} from '../../application/commands/rotate-seed.command';
import {
  type IUpdateClientSeedCommand,
  UpdateClientSeedCommandInput,
  UpdateClientSeedCommandOutput,
} from '../../application/commands/update-client-seed.command';
import {
  GetActiveSeedQueryInput,
  GetActiveSeedQueryOutput,
  type IGetActiveSeedQuery,
} from '../../application/queries/get-active-seed.query';

@ApiTags('seeds')
@Controller('seeds')
export class SeedController {
  constructor(
    @Inject(QueryToken.GET_ACTIVE_SEED)
    private readonly _getActiveSeedQuery: IGetActiveSeedQuery,
    @Inject(CommandToken.UPDATE_CLIENT_SEED)
    private readonly _updateClientSeedCommand: IUpdateClientSeedCommand,
    @Inject(CommandToken.ROTATE_SEED)
    private readonly _rotateSeedCommand: IRotateSeedCommand,
  ) {}

  @Get('active')
  @ValidateSessionHash()
  @ApiOperation({
    summary: 'Get active seed pair',
    description:
      'Returns the active seed pair info for the authenticated player. The server seed is hidden (only its hash is returned) until the seed is rotated.',
  })
  @ApiResponse({
    status: 200,
    description: 'Active seed info',
    type: GetActiveSeedQueryOutput,
  })
  getActiveSeed(
    @Query() input: GetActiveSeedQueryInput,
  ): Promise<GetActiveSeedQueryOutput> {
    return this._getActiveSeedQuery.execute(input);
  }

  @Post('client-seed')
  @RateLimit({ playerLimit: 20, merchantLimit: 200, windowSec: 60 })
  @ValidateSessionHash()
  @ApiOperation({
    summary: 'Update client seed',
    description:
      'Updates the client seed on the active seed pair. Only allowed before any bets have been placed (nonce = 0).',
  })
  @ApiResponse({
    status: 200,
    description: 'Client seed updated',
    type: UpdateClientSeedCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'No active seed or seed already used for bets',
  })
  updateClientSeed(
    @Body() input: UpdateClientSeedCommandInput,
  ): Promise<UpdateClientSeedCommandOutput> {
    return this._updateClientSeedCommand.execute(input);
  }

  @Post('rotate')
  @RateLimit({ playerLimit: 20, merchantLimit: 200, windowSec: 60 })
  @ValidateSessionHash()
  @ApiOperation({
    summary: 'Rotate seed pair',
    description:
      'Deactivates the current seed pair (revealing the server seed for verification) and creates a new pair. Optionally accepts a custom client seed for the new pair.',
  })
  @ApiResponse({
    status: 200,
    description: 'Seed rotated with previous seed revealed',
    type: RotateSeedCommandOutput,
  })
  rotateSeed(
    @Body() input: RotateSeedCommandInput,
  ): Promise<RotateSeedCommandOutput> {
    return this._rotateSeedCommand.execute(input);
  }
}
