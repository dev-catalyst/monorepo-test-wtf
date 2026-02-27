import { Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { type ISessionContext } from '../../../common/infrastructure/services/session-context.service';

export class UpdateClientSeedCommandInput {
  @ApiProperty({
    description: 'New client seed value',
    type: String,
    example: 'my-custom-seed-2024',
  })
  @IsString({ message: 'Client seed must be a valid string' })
  @IsNotEmpty({ message: 'Client seed is required' })
  @MinLength(1, { message: 'Client seed must not be empty' })
  @MaxLength(64, { message: 'Client seed must be 64 characters or less' })
  client_seed!: string;

  @ApiProperty({
    description: 'Encoded session hash to authenticate',
    type: String,
    example: 'a1b2c3d4e5f6...',
  })
  @IsString({ message: 'Session hash must be a valid string' })
  @IsNotEmpty({ message: 'Session hash is required' })
  hash!: string;
}

export class UpdateClientSeedCommandOutput {
  @ApiProperty({
    description: 'SHA-256 hash of the server seed',
    type: String,
    example: 'a1b2c3d4...',
  })
  server_seed_hash!: string;

  @ApiProperty({
    description: 'Updated client seed',
    type: String,
    example: 'my-custom-seed-2024',
  })
  client_seed!: string;
}

export interface IUpdateClientSeedCommand {
  execute(
    input: UpdateClientSeedCommandInput,
  ): Promise<UpdateClientSeedCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class UpdateClientSeedCommand
  extends Command<UpdateClientSeedCommandInput, UpdateClientSeedCommandOutput>
  implements IUpdateClientSeedCommand
{
  constructor(
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
  ) {
    super();
  }

  protected async implementation(): Promise<UpdateClientSeedCommandOutput> {
    const { client_seed } = this._input;
    const { playerId, merchantId } = this._sessionContext;

    const activeSeed = await this._dbContext.gameSeedRepository.findActiveSeed(
      playerId,
      merchantId,
    );

    if (!activeSeed) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_PARAMETER_VALUE,
        'No active seed found',
        'Player does not have an active seed pair. Place a bet to auto-create one, or rotate to generate a new pair.',
      );
    }

    if (activeSeed.nonce > 0) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_PARAMETER_VALUE,
        'Cannot change client seed after bets',
        `Active seed has been used for ${activeSeed.nonce} bet(s). Rotate the seed first to start a new pair.`,
      );
    }

    const updatedSeed =
      await this._dbContext.gameSeedRepository.updateClientSeed(
        activeSeed.id,
        client_seed,
      );

    return {
      server_seed_hash: updatedSeed.serverSeedHash,
      client_seed: updatedSeed.clientSeed,
    };
  }
}
