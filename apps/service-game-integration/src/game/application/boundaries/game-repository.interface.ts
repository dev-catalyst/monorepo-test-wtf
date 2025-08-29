import { PaginationQueryInput } from '../../../common/application/query.interface';
import { Game } from '../../domain/entities/game.entity';

export interface IGameRepository {
  list(pagination: PaginationQueryInput): Promise<Game[]>;

  count(pagination: PaginationQueryInput): Promise<number>;
}
