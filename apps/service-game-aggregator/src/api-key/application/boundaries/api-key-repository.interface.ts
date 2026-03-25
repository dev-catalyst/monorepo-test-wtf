import { ApiKey } from '../../domain/entities/api-key.entity';

export interface IApiKeyRepository {
  findByKeyHash(keyHash: string): Promise<ApiKey | null>;
  updateLastUsed(id: string): Promise<void>;
}
