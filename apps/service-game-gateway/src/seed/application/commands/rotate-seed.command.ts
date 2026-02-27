import { Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { createSeedPair } from '@wtfstudios/rng';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { type ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import { GameSeed } from '../../domain/entities/game-seed.entity';

export class PreviousSeedOutput {
  @ApiProperty({
    description: 'Revealed server seed (for verification)',
    type: String,
  })
  server_seed!: string;

  @ApiProperty({
    description: 'SHA-256 hash of the server seed',
    type: String,
  })
  server_seed_hash!: string;

  @ApiProperty({
    description: 'Client seed that was used',
    type: String,
  })
  client_seed!: string;

  @ApiProperty({
    description: 'Total bets placed with this seed pair',
    type: Number,
    example: 42,
  })
  nonce!: number;
}

export class NewSeedOutput {
  @ApiProperty({
    description: 'SHA-256 hash of the new server seed',
    type: String,
  })
  server_seed_hash!: string;

  @ApiProperty({
    description: 'Client seed for the new pair',
    type: String,
  })
  client_seed!: string;
}

export class RotateSeedCommandInput {
  @ApiPropertyOptional({
    description: 'Optional client seed for the new pair',
    type: String,
    example: 'my-custom-seed',
  })
  @IsOptional()
  @IsString({ message: 'Client seed must be a valid string' })
  @MaxLength(64, { message: 'Client seed must be 64 characters or less' })
  client_seed?: string;

  @ApiProperty({
    description: 'Encoded session hash to authenticate',
    type: String,
    example: 'a1b2c3d4e5f6...',
  })
  @IsString({ message: 'Session hash must be a valid string' })
  @IsNotEmpty({ message: 'Session hash is required' })
  hash!: string;
}

export class RotateSeedCommandOutput {
  @ApiPropertyOptional({
    description: 'Previous seed with revealed server seed',
    type: PreviousSeedOutput,
  })
  previous_seed?: PreviousSeedOutput;

  @ApiProperty({
    description: 'New active seed pair',
    type: NewSeedOutput,
  })
  new_seed!: NewSeedOutput;
}

export interface IRotateSeedCommand {
  execute(input: RotateSeedCommandInput): Promise<RotateSeedCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class RotateSeedCommand
  extends Command<RotateSeedCommandInput, RotateSeedCommandOutput>
  implements IRotateSeedCommand
{
  constructor(
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
  ) {
    super();
  }

  protected async implementation(): Promise<RotateSeedCommandOutput> {
    const { client_seed } = this._input;
    const { playerId, merchantId } = this._sessionContext;

    // Deactivate and reveal existing seed if one exists
    let previousSeed: PreviousSeedOutput | undefined;
    const activeSeed = await this._dbContext.gameSeedRepository.findActiveSeed(
      playerId,
      merchantId,
    );

    if (activeSeed) {
      const revealed =
        await this._dbContext.gameSeedRepository.deactivateAndReveal(
          activeSeed.id,
        );

      previousSeed = {
        server_seed: revealed.serverSeed,
        server_seed_hash: revealed.serverSeedHash,
        client_seed: revealed.clientSeed,
        nonce: revealed.nonce,
      };
    }

    // Create new seed pair
    const seedPair = createSeedPair(client_seed);
    const newSeed = await this._dbContext.gameSeedRepository.create(
      new GameSeed({
        playerId,
        merchantId,
        serverSeed: seedPair.serverSeed,
        serverSeedHash: seedPair.serverSeedHash,
        clientSeed: seedPair.clientSeed,
      }),
    );

    return {
      previous_seed: previousSeed,
      new_seed: {
        server_seed_hash: newSeed.serverSeedHash,
        client_seed: newSeed.clientSeed,
      },
    };
  }
}
