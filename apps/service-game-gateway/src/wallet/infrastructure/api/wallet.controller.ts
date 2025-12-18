import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { QueryToken } from '../../../common/di-tokens';
import {
  AuthenticateSessionQueryInput,
  AuthenticateSessionQueryOutput,
  type IAuthenticateSessionQuery,
} from '../../application/queries/authenticate-session.query';

@ApiTags('wallet')
@Controller('wallet')
export class WalletController {
  constructor(
    @Inject(QueryToken.AUTHENTICATE_SESSION)
    private readonly _authenticateSessionQuery: IAuthenticateSessionQuery,
  ) {}

  @Post('authenticate')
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
}
