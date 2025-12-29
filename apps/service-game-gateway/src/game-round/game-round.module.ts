import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { HttpService } from '@wtfstudios/common';

import { DIToken } from '../common/di-tokens';

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [
    {
      provide: DIToken.HTTP_SERVICE,
      useClass: HttpService,
    },
  ],
  exports: [],
})
export class GameRoundModule {}
