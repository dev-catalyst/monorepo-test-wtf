import { Module } from '@nestjs/common';

import { GameController } from './infrastructure/api/game.controller';

@Module({
  imports: [],
  controllers: [GameController],
  providers: [],
  exports: [],
})
export class GameModule {}
