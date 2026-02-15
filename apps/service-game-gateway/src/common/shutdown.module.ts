import { Global, Module } from '@nestjs/common';

import { ShutdownStateService } from '@wtfstudios/common';

import { ServiceToken } from './di-tokens';
import { ShutdownInterceptor } from './infrastructure/interceptors/shutdown.interceptor';
import { ShutdownControllerKafka } from './infrastructure/kafka/shutdown.controller.kafka';

@Global()
@Module({
  controllers: [ShutdownControllerKafka],
  providers: [
    {
      provide: ServiceToken.SHUTDOWN_STATE_SERVICE,
      useClass: ShutdownStateService,
    },
    ShutdownInterceptor,
  ],
  exports: [ServiceToken.SHUTDOWN_STATE_SERVICE, ShutdownInterceptor],
})
export class ShutdownModule {}
