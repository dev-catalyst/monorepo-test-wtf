import { Inject, Injectable, Logger, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';

import type { Request } from 'express';

import type { IDbContext } from '../../../common/application/db-context.interface';
import { DIToken } from '../../../common/di-tokens';
import { GameSessionActivity } from '../../domain/entities/game-session-activity.entity';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';
import { type IGameSessionActivityService } from './game-session-activity-service.interface';

@Injectable({ scope: Scope.REQUEST })
export class GameSessionActivityService implements IGameSessionActivityService {
  private readonly _logger = new Logger(GameSessionActivityService.name);
  constructor(
    @Inject(REQUEST) private readonly _request: Request,
    @Inject(DIToken.DB_CONTEXT)
    private readonly _dbContext: IDbContext,
  ) {}

  async logActivity(
    sessionId: string,
    activity: GameSessionActivityType,
    details?: Record<string, unknown>,
  ): Promise<void> {
    const gameSessionActivity = new GameSessionActivity({
      sessionId,
      activity,
      details,
      ipAddress: this.extractIp(this._request) || 'unknown',
      userAgent:
        (this._request?.headers?.['user-agent'] as string) || 'unknown',
    });

    this._logger.debug(
      `session_id: ${sessionId}; activity: ${activity}, details: ${JSON.stringify(details)}`,
    );

    await this._dbContext.gameSessionActivityRepository.create(
      gameSessionActivity,
    );
  }

  private extractIp(request?: any): string | undefined {
    if (!request) return undefined;

    const forwarded = request.headers?.['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }

    return request.ip || request.socket?.remoteAddress;
  }
}
