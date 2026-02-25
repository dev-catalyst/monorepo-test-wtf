import { PaginationQueryInput } from '../../../common/application/query.interface';
import { GameSessionActivity } from '../../domain/entities/game-session-activity.entity';

export interface IGameSessionActivityRepository {
  create(args: GameSessionActivity): Promise<GameSessionActivity>;
  list(
    pagination: PaginationQueryInput<GameSessionActivity>,
  ): Promise<GameSessionActivity[]>;
  count(pagination: PaginationQueryInput<GameSessionActivity>): Promise<number>;
}
