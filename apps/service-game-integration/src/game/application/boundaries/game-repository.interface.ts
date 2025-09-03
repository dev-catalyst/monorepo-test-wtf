import { PaginationQueryInput } from '../../../common/application/query.interface';
import { Game } from '../../domain/entities/game.entity';

export interface IGameRepository {
  get(args: Partial<Game>): Promise<Game | null>;

  list(pagination: PaginationQueryInput): Promise<Game[]>;

  count(pagination: PaginationQueryInput): Promise<number>;
}
