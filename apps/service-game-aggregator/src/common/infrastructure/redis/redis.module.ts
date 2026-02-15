import { Global, Module } from '@nestjs/common';

import { RedisModule as CommonRedisModule } from '@wtfstudios/common';

@Global()
@Module({
  imports: [CommonRedisModule],
  exports: [CommonRedisModule],
})
export class RedisModule {}
