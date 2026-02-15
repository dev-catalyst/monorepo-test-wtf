import { Module } from '@nestjs/common';

import {
  RedisModule as CommonRedisModule,
  REDIS_CLIENT_TOKEN,
} from '@wtfstudios/common';

import { DIToken } from '../../di-tokens';

// Re-export the shared Redis module from common library
// This provides DIToken.REDIS_CLIENT using the common implementation
@Module({
  imports: [CommonRedisModule],
  providers: [
    {
      provide: DIToken.REDIS_CLIENT,
      useExisting: REDIS_CLIENT_TOKEN,
    },
  ],
  exports: [DIToken.REDIS_CLIENT, CommonRedisModule],
})
export class RedisModule {}
