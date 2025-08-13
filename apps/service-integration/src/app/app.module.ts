import { Module } from '@nestjs/common';

import { DatabaseClientModule } from '@libs/db-client';

import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [DatabaseClientModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
