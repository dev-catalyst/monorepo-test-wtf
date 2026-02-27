import { Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import { Query } from '../../../common/application/query.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { type ISessionContext } from '../../../common/infrastructure/services/session-context.service';

export class GetActiveSeedQueryInput {
  @ApiProperty({
    description: 'Encoded session hash to authenticate',
    type: String,
    example: 'a1b2c3d4e5f6...',
  })
  @IsString({ message: 'Session hash must be a valid string' })
  @IsNotEmpty({ message: 'Session hash is required' })
  hash!: string;
}

export class GetActiveSeedQueryOutput {
  @ApiProperty({
    description: 'Whether the player has an active seed',
    type: Boolean,
    example: true,
  })
  has_active_seed!: boolean;

  @ApiPropertyOptional({
    description: 'SHA-256 hash of the server seed (for verification)',
    type: String,
    example: 'a1b2c3d4...',
  })
  server_seed_hash?: string;

  @ApiPropertyOptional({
    description: 'Client seed',
    type: String,
    example: 'my-custom-seed',
  })
  client_seed?: string;

  @ApiPropertyOptional({
    description: 'Current nonce (number of bets placed with this seed pair)',
    type: Number,
    example: 42,
  })
  nonce?: number;
}

export interface IGetActiveSeedQuery {
  execute(input: GetActiveSeedQueryInput): Promise<GetActiveSeedQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetActiveSeedQuery
  extends Query<GetActiveSeedQueryInput, GetActiveSeedQueryOutput>
  implements IGetActiveSeedQuery
{
  constructor(
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
  ) {
    super();
  }

  protected async implementation(): Promise<GetActiveSeedQueryOutput> {
    const { playerId, merchantId } = this._sessionContext;

    const activeSeed = await this._dbContext.gameSeedRepository.findActiveSeed(
      playerId,
      merchantId,
    );

    if (!activeSeed) {
      return { has_active_seed: false };
    }

    return {
      has_active_seed: true,
      server_seed_hash: activeSeed.serverSeedHash,
      client_seed: activeSeed.clientSeed,
      nonce: activeSeed.nonce,
    };
  }
}
