import type { ApiKey as PrismaApiKey } from '@wtfstudios/db-client-aggregator';

import { ApiKey } from '../../domain/entities/api-key.entity';

export class ApiKeyMapper {
  static toDto(raw: PrismaApiKey): ApiKey {
    return new ApiKey({
      id: raw.id,
      name: raw.name,
      keyHash: raw.key_hash,
      isActive: raw.is_active,
      lastUsedAt: raw.last_used_at,
      createdAt: raw.created_at,
    });
  }
}
