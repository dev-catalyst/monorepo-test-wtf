import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { HttpService } from '@wtfstudios/common';

import { DIToken, ServiceToken } from '../common/di-tokens';
import { MathModelRegistryService } from './infrastructure/services/math-model-registry.service';
import { PlinkoMathModelService } from './infrastructure/services/plinko-math-model.service';
import { RoyalFlushMathModelService } from './infrastructure/services/royal-flush-math-model.service';

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [
    {
      provide: DIToken.HTTP_SERVICE,
      useClass: HttpService,
    },
    PlinkoMathModelService,
    RoyalFlushMathModelService,
    {
      provide: ServiceToken.MATH_MODELS,
      useFactory: (
        plinko: PlinkoMathModelService,
        royalFlush: RoyalFlushMathModelService,
      ) => [plinko, royalFlush],
      inject: [PlinkoMathModelService, RoyalFlushMathModelService],
    },
    {
      provide: ServiceToken.MATH_MODEL,
      useClass: MathModelRegistryService,
    },
  ],
  exports: [ServiceToken.MATH_MODEL],
})
export class GameRoundModule {}
