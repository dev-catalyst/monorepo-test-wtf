import { Module } from '@nestjs/common';

import { DatabaseClient } from './db-client.js';

@Module({
  controllers: [],
  providers: [DatabaseClient],
  exports: [DatabaseClient],
})
export class DatabaseClientModule {}
