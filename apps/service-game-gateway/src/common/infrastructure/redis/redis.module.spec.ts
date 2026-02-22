import { RedisModule as CommonRedisModule } from '@wtfstudios/common';

import { RedisModule } from './redis.module';

describe('RedisModule', () => {
  it('should import and export CommonRedisModule', () => {
    const imports = Reflect.getMetadata('imports', RedisModule) ?? [];
    const exports = Reflect.getMetadata('exports', RedisModule) ?? [];

    expect(imports).toContain(CommonRedisModule);
    expect(exports).toContain(CommonRedisModule);
  });

});
