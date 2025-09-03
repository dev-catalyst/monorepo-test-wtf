import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsBoolean, IsEnum, IsString } from 'class-validator';

import { Command } from '../../../common/application/command.interface';
import { Currency } from '../../../common/domain/enums/currency.enum';
import { Language } from '../../../common/domain/enums/language.enum';
import { GameSession } from '../../domain/entities/game-session.entity';

export class InitGameCommandInput {
  @ApiProperty({
    description: 'Unique identifier for the game to be initialized',
    type: String,
    example: 'game123',
  })
  @IsString()
  id: string;

  @ApiProperty({
    description: 'Unique identifier for the player',
    type: String,
    example: 'player456',
  })
  @IsString()
  player_id: string;

  @ApiProperty({
    description: 'Currency code for the game session',
    type: String,
    example: 'USD',
    enum: Currency,
  })
  @IsEnum(Currency)
  currency: string;

  @ApiProperty({
    description: 'Session identifier for the game session',
    type: String,
    example: 'session789',
  })
  @IsString()
  session_id: string;

  @ApiProperty({
    description: 'URL to return to after the game session ends',
    type: String,
    example: 'https://example.com/return',
  })
  @IsString()
  return_url: string;

  @ApiProperty({
    description: 'Language code for the game session',
    type: String,
    example: 'EN',
    enum: Language,
  })
  @IsEnum(Language)
  language: string;

  @ApiProperty({
    description: 'Flag indicating if the game is in demo mode',
    type: Boolean,
    example: false,
  })
  @IsBoolean()
  is_demo: boolean;
}
export class InitGameCommandOutput {
  @ApiProperty({
    description: 'URL to access the initialized game',
    type: String,
    example: 'https://example.com/games/game123',
  })
  url: string;
}

@Injectable({ scope: Scope.REQUEST })
export class InitGameSessionCommand extends Command<
  InitGameCommandInput,
  InitGameCommandOutput
> {
  protected async implementation(): Promise<InitGameCommandOutput> {
    const {
      id,
      player_id,
      currency,
      session_id,
      return_url,
      language,
      is_demo,
    } = this._input;

    const game = await this._dbContext.gameRepository.get({ id });

    if (!game) {
      throw new Error('Game not found');
    }

    const gameSessionArgs = new GameSession(
      null,
      '01f4d2b4-6d6e-4c3a-8b1e-1234567890ab', // merchant_id, to be replaced with actual value
      id,
      player_id,
      currency as Currency,
      session_id,
      return_url,
      language as Language,
      is_demo,
    );

    const session =
      await this._dbContext.gameSessionRepository.create(gameSessionArgs);

    session.initializeSession(this._eventDispatcher);

    // Here you would implement the logic to initialize the game.
    // For now, we return a dummy output.
    return {
      url: `https://example.com/games/${session.id}`,
    };
  }
}
