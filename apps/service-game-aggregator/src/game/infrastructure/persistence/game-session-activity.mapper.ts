import {
  GameSessionActivity as GameSessionActivityEntity,
  Prisma,
} from '@wtfstudios/db-client-aggregator';

import { GameSessionActivity } from '../../domain/entities/game-session-activity.entity';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';

import GameSessionActivityCreateInput = Prisma.GameSessionActivityCreateInput;
import GameSessionActivityWhereInput = Prisma.GameSessionActivityWhereInput;

export class GameSessionActivityMapper {
  static toDto(entity: GameSessionActivityEntity): GameSessionActivity {
    const { id, session_id, activity, details, ip_address, user_agent } =
      entity;

    return new GameSessionActivity({
      gameSessionActivityId: id,
      sessionId: session_id,
      activity: activity as GameSessionActivityType,
      details: details as Record<string, unknown>,
      ...(ip_address && { ipAddress: ip_address }),
      ...(user_agent && { userAgent: user_agent }),
    });
  }

  static toWhereEntity(
    dto: Partial<GameSessionActivity>,
  ): GameSessionActivityWhereInput {
    const { gameSessionActivityId, sessionId, activity, ipAddress, userAgent } =
      dto;

    return {
      ...(gameSessionActivityId && { id: gameSessionActivityId }),
      ...(sessionId && { session_id: sessionId }),
      ...(activity && { activity: activity }),
      ...(ipAddress && { ip_address: ipAddress }),
      ...(userAgent && { user_agent: userAgent }),
    };
  }

  static toCreateEntity(
    dto: GameSessionActivity,
  ): GameSessionActivityCreateInput {
    const { sessionId, activity, details, ipAddress, userAgent } = dto;

    return {
      session: {
        connect: { id: sessionId },
      },
      activity,
      ...(details && { details: details as Prisma.JsonObject }),
      ...(ipAddress && { ip_address: ipAddress }),
      ...(userAgent && { user_agent: userAgent }),
    };
  }
}
