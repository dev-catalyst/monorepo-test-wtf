import { Inject, Injectable, Logger, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { REQUEST } from '@nestjs/core';
import { ApiProperty } from '@nestjs/swagger';

import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import type { Request } from 'express';

import {
  ApiErrorCode,
  BusinessLogicException,
  Currency,
  Language,
  MaxConcurrentSessionsException,
  SecurityService,
  Utilities,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { GameSession } from '../../domain/entities/game-session.entity';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';
import type { IGameSessionActivityService } from '../services/game-session-activity-service.interface';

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
  id!: string;

  @ApiProperty({
    description: 'Unique identifier for the player',
    type: String,
    example: 'player456',
  })
  @IsString({ message: 'Player ID must be a valid string' })
  @IsNotEmpty({ message: 'Player ID is required' })
  @MinLength(3, { message: 'Player ID must be at least 3 characters long' })
  @MaxLength(100, { message: 'Player ID must not exceed 100 characters' })
  player_id!: string;

  @ApiProperty({
    description: 'Currency code for the game session',
    type: String,
    example: 'USD',
    enum: Currency,
  })
  @IsEnum(Currency, { message: 'Currency must be a valid currency code' })
  currency!: Currency;

  @ApiProperty({
    description: 'Session identifier for the game session',
    type: String,
    example: 'session789',
  })
  @IsString({ message: 'Session ID must be a valid string' })
  @IsNotEmpty({ message: 'Session ID is required' })
  @MinLength(3, { message: 'Session ID must be at least 3 characters long' })
  @MaxLength(100, { message: 'Session ID must not exceed 100 characters' })
  session_id!: string;

  @ApiProperty({
    description: 'URL to return to after the game session ends',
    type: String,
    example: 'https://example.com/return',
  })
  @IsString({ message: 'Return URL must be a valid string' })
  @IsNotEmpty({ message: 'Return URL is required' })
  @IsUrl({}, { message: 'Return URL must be a valid URL format' })
  return_url!: string;

  @ApiProperty({
    description: 'Language code for the game session',
    type: String,
    example: 'EN',
    enum: Language,
  })
  @IsEnum(Language, { message: 'Language must be a valid language code' })
  language!: Language;

  @ApiProperty({
    description: 'Flag indicating if the game is in demo mode',
    type: Boolean,
    example: false,
    required: false,
  })
  @IsBoolean({ message: 'Demo mode flag must be a boolean value' })
  @IsOptional()
  is_demo?: boolean;
}
export class InitGameCommandOutput {
  @ApiProperty({
    description: 'URL to access the initialized game',
    type: String,
    example: 'https://example.com/games/game123',
  })
  url!: string;
}

export interface IInitGameSessionCommand {
  execute(args: InitGameCommandInput): Promise<InitGameCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class InitGameSessionCommand
  extends Command<InitGameCommandInput, InitGameCommandOutput>
  implements IInitGameSessionCommand
{
  private readonly _logger = new Logger(InitGameSessionCommand.name);

  constructor(
    @Inject(REQUEST) private readonly _request: Request,
    @Inject(ConfigService)
    private readonly _configService: ConfigService,
    @Inject(SecurityService)
    private readonly _securityService: SecurityService,
    @Inject(ServiceToken.GAME_SESSION_ACTIVITY_SERVICE)
    private readonly _sessionActivityService: IGameSessionActivityService,
  ) {
    super();
  }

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

    const merchantId = this._request.headers['x-merchant-id'] as string;
    const merchant = await this._dbContext.merchantRepository.get({
      merchantId,
    });

    if (!merchant) {
      throw new BusinessLogicException(
        ApiErrorCode.MERCHANT_NOT_FOUND,
        'Merchant not found or invalid merchant ID',
        'Authentication failed. Please provide a valid merchant ID.',
      );
    }

    // Check concurrent session limit
    const activeSessions =
      await this._dbContext.gameSessionRepository.countActiveSessions(
        player_id,
        merchantId,
      );

    if (activeSessions >= merchant.maxConcurrentSessions) {
      throw new MaxConcurrentSessionsException(merchant.maxConcurrentSessions);
    }

    let session: GameSession;
    try {
      const gameSessionArgs = new GameSession({
        currency,
        externalSessionId: session_id,
        gameId: game.gameId,
        isDemo: is_demo || false,
        language: language,
        merchantId,
        playerId: player_id,
        returnUrl: return_url,
        status: GameSessionStatus.INITIATED,
      });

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

    // Audit log is intentionally part of the transaction — if it fails,
    // the session creation is rolled back to prevent unaudited sessions.
    await this._sessionActivityService.logActivity(
      session.gameSessionId,
      GameSessionActivityType.CREATED,
      {
        gameId: game.gameId,
        playerId: player_id,
        merchantId,
        currency,
        isDemo: is_demo || false,
      },
    );

    const gameLauncherUrl =
      game.url || this._configService.getOrThrow<string>('GAME_LAUNCHER_URL');

    const gameParams = {
      currency,
      game_id: game.gameId,
      player_id,
      merchant_id: merchantId,
      session_id: session.gameSessionId,
      event_types: game.eventTypes,
    };
    const hash = this._securityService.encrypt(JSON.stringify(gameParams));
    const gameUrlParams = Utilities.toQueryString(
      game.isEncrypted ? { hash } : gameParams,
    );

    this._logger.log(
      `session_id:'${session.gameSessionId}'; Game URL:'${gameLauncherUrl}?${gameUrlParams}'`,
    );

    return {
      url: `${gameLauncherUrl}?${gameUrlParams}`,
    };
  }
}
