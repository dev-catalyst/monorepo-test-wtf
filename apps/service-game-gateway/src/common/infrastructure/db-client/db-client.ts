import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@wtfstudios/db-client-game-gateway';

@Injectable()
export class DatabaseClient
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(configService: ConfigService) {
    const adapter = new PrismaPg({
      connectionString: configService.getOrThrow<string>(
        'DATABASE_URL_GAME_GATEWAY',
      ),
      ...(configService.getOrThrow<string>('DATABASE_SSL') && {
        ssl: {
          rejectUnauthorized: false,
        },
      }),
    });
    super({ adapter, log: ['warn', 'error'] });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
