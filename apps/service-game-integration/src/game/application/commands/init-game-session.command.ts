import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

import { Command } from '../../../common/application/command.interface';
import { ApiErrorCode } from '../../../common/domain/enums/api-error-codes.enum';
import { Currency } from '../../../common/domain/enums/currency.enum';
import { Language } from '../../../common/domain/enums/language.enum';
import { BusinessLogicException } from '../../../common/infrastructure/exceptions/api.exceptions';
import { GameSession } from '../../domain/entities/game-session.entity';

export class InitGameCommandInput {
  @ApiProperty({
    description: 'Unique identifier for the game to be initialized',
    type: String,
    example: 'game123',
  })
  @IsString({ message: 'Game ID must be a valid string' })
  @IsNotEmpty({ message: 'Game ID is required' })
  @MinLength(3, { message: 'Game ID must be at least 3 characters long' })
  @MaxLength(50, { message: 'Game ID must not exceed 50 characters' })
  id: string;

  @ApiProperty({
    description: 'Unique identifier for the player',
    type: String,
    example: 'player456',
  })
  @IsString({ message: 'Player ID must be a valid string' })
  @IsNotEmpty({ message: 'Player ID is required' })
  @MinLength(3, { message: 'Player ID must be at least 3 characters long' })
  @MaxLength(100, { message: 'Player ID must not exceed 100 characters' })
  player_id: string;

  @ApiProperty({
    description: 'Currency code for the game session',
    type: String,
    example: 'USD',
    enum: Currency,
  })
  @IsEnum(Currency, { message: 'Currency must be a valid currency code' })
  currency: string;

  @ApiProperty({
    description: 'Session identifier for the game session',
    type: String,
    example: 'session789',
  })
  @IsString({ message: 'Session ID must be a valid string' })
  @IsNotEmpty({ message: 'Session ID is required' })
  @MinLength(3, { message: 'Session ID must be at least 3 characters long' })
  @MaxLength(100, { message: 'Session ID must not exceed 100 characters' })
  session_id: string;

  @ApiProperty({
    description: 'URL to return to after the game session ends',
    type: String,
    example: 'https://example.com/return',
  })
  @IsString({ message: 'Return URL must be a valid string' })
  @IsNotEmpty({ message: 'Return URL is required' })
  @IsUrl({}, { message: 'Return URL must be a valid URL format' })
  return_url: string;

  @ApiProperty({
    description: 'Language code for the game session',
    type: String,
    example: 'EN',
    enum: Language,
  })
  @IsEnum(Language, { message: 'Language must be a valid language code' })
  language: string;

  @ApiProperty({
    description: 'Flag indicating if the game is in demo mode',
    type: Boolean,
    example: false,
  })
  @IsBoolean({ message: 'Demo mode flag must be a boolean value' })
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

export interface IInitGameSessionCommand {
  execute(args: InitGameCommandInput): Promise<InitGameCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class InitGameSessionCommand
  extends Command<InitGameCommandInput, InitGameCommandOutput>
  implements IInitGameSessionCommand
{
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

    const game = await this._dbContext.gameRepository.get({ gameId: id });

    if (!game) {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_NOT_FOUND,
        `Game with ID '${id}' not found`,
        'Please verify the game ID and ensure it exists in our system',
      );
    }

    let session: GameSession;
    try {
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

      session =
        await this._dbContext.gameSessionRepository.create(gameSessionArgs);
    } catch {
      throw new BusinessLogicException(
        ApiErrorCode.SESSION_CREATION_FAILED,
        'Failed to create game session',
        'An error occurred while initializing the game session. Please try again.',
      );
    }

    session.initializeSession(this._eventDispatcher);

    // Here you would implement the logic to initialize the game.
    // For now, we return a dummy output.
    return {
      url: `https://example.com/games/${session.gameSessionId}`,
    };
  }
}
