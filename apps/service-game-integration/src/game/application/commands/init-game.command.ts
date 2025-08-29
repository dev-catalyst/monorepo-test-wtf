import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsString } from 'class-validator';

import { Command } from '../../../common/application/command.interface';

export class InitGameCommandInput {
  @ApiProperty({
    description: 'Unique identifier for the game to be initialized',
    type: String,
    example: 'game123',
  })
  @IsString()
  gameId: string;
}
export class InitGameCommandOutput {
  @ApiProperty({
    description: 'URL to access the initialized game',
    type: String,
    example: 'https://example.com/game-init/game123',
  })
  url: string;
}

@Injectable({ scope: Scope.REQUEST })
export class InitGameCommand extends Command<
  InitGameCommandInput,
  InitGameCommandOutput
> {
  protected implementation(): InitGameCommandOutput {
    const { gameId } = this._input;
    // Here you would implement the logic to initialize the game.
    // For now, we return a dummy output.
    return {
      url: `https://example.com/game-init/${gameId}`,
    };
  }
}
