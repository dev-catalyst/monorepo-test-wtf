import { Global, Module } from '@nestjs/common';

import { RateLimiterService } from '@wtfstudios/common';

import { ServiceToken } from './di-tokens';
import { RateLimitInterceptor } from './infrastructure/interceptors/rate-limit.interceptor';

@Global()
@Module({
  providers: [
    {
      provide: ServiceToken.RATE_LIMITER_SERVICE,
      useClass: RateLimiterService,
    },
    RateLimitInterceptor,
  ],
  exports: [ServiceToken.RATE_LIMITER_SERVICE, RateLimitInterceptor],
})
export class RateLimitModule {}
