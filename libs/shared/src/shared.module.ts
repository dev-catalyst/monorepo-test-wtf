import { Module } from '@nestjs/common';

import { LoggingInterceptor } from './interceptors';
import { SecurityService, SwaggerService } from './services';

@Module({
  imports: [],
  providers: [LoggingInterceptor, SecurityService, SwaggerService],
  exports: [LoggingInterceptor, SecurityService, SwaggerService],
})
export class SharedModule {}
