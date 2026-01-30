import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { HttpService } from '@wtfstudios/common';

import { DIToken, ServiceToken } from '../common/di-tokens';
import { PlinkoMathModelService } from './infrastructure/services/plinko-math-model.service';

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [
    {
      provide: DIToken.HTTP_SERVICE,
      useClass: HttpService,
    },
    {
      provide: ServiceToken.MATH_MODEL,
      useClass: PlinkoMathModelService,
    },
  ],
  exports: [
    {
      provide: ServiceToken.MATH_MODEL,
      useClass: PlinkoMathModelService,
    },
  ],
})
export class GameRoundModule {}
