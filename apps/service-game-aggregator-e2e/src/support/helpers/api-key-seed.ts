import { createHash } from 'crypto';

import { prisma } from './prisma';

// Known test API key — 64 hex chars, only used in tests
export const TEST_API_KEY =
  'aaaaaaaabbbbbbbbccccccccddddddddeeeeeeeeffffffff0000000011111111';

const TEST_API_KEY_HASH = createHash('sha256')
  .update(TEST_API_KEY)
  .digest('hex');

export const TEST_API_KEY_ID = '00000000-0000-0000-0000-000000000001';

export function adminHeaders() {
  return { 'x-api-key': TEST_API_KEY };
}

export async function seedTestApiKey(): Promise<void> {
  await prisma.$executeRaw`
    INSERT INTO api_keys (id, name, key_hash, is_active, created_at)
    VALUES (${TEST_API_KEY_ID}, 'test-admin', ${TEST_API_KEY_HASH}, true, now())
    ON CONFLICT (key_hash) DO NOTHING
  `;
}

export async function cleanupTestApiKeys(): Promise<void> {
  await prisma.$executeRaw`DELETE FROM api_keys WHERE name = 'test-admin'`;
}
