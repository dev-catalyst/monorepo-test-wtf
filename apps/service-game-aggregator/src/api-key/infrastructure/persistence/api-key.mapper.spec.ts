import type { ApiKey as PrismaApiKey } from '@wtfstudios/db-client-aggregator';

import { ApiKey } from '../../domain/entities/api-key.entity';
import { ApiKeyMapper } from './api-key.mapper';

describe('ApiKeyMapper', () => {
  const baseRaw: PrismaApiKey = {
    id: 'key-id-1',
    name: 'Test Key',
    key_hash: 'abc123hashvalue',
    is_active: true,
    last_used_at: new Date('2026-01-15T10:00:00.000Z'),
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  };

  describe('toDto', () => {
    it('should map all Prisma fields to entity getters correctly', () => {
      const result = ApiKeyMapper.toDto(baseRaw);

      expect(result).toBeInstanceOf(ApiKey);
      expect(result.id).toBe(baseRaw.id);
      expect(result.name).toBe(baseRaw.name);
      expect(result.keyHash).toBe(baseRaw.key_hash);
      expect(result.isActive).toBe(baseRaw.is_active);
      expect(result.lastUsedAt).toBe(baseRaw.last_used_at);
      expect(result.createdAt).toBe(baseRaw.created_at);
    });

    it('should handle null last_used_at', () => {
      const rawWithNullLastUsed: PrismaApiKey = {
        ...baseRaw,
        last_used_at: null,
      };

      const result = ApiKeyMapper.toDto(rawWithNullLastUsed);

      expect(result).toBeInstanceOf(ApiKey);
      expect(result.lastUsedAt).toBeNull();
    });
  });
});
