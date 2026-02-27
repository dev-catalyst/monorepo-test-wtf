import { Module } from '@nestjs/common';

import { StgDifficultyService } from './application/services/stg-difficulty.service';
import { StgResultService } from './application/services/stg-result.service';
import { WtcDifficultyService } from './application/services/wtc-difficulty.service';
import { WtcResultService } from './application/services/wtc-result.service';

@Module({
  controllers: [],
  providers: [
    WtcDifficultyService,
    StgDifficultyService,
    WtcResultService,
    StgResultService,
  ],
  exports: [
    WtcDifficultyService,
    StgDifficultyService,
    WtcResultService,
    StgResultService,
  ],
})
export class GameDifficultyModule {}
