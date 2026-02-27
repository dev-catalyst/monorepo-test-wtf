import { Module } from '@nestjs/common';

import { CommandToken, QueryToken } from '../common/di-tokens';
import { RotateSeedCommand } from './application/commands/rotate-seed.command';
import { UpdateClientSeedCommand } from './application/commands/update-client-seed.command';
import { GetActiveSeedQuery } from './application/queries/get-active-seed.query';
import { SeedController } from './infrastructure/api/seed.controller';

@Module({
  controllers: [SeedController],
  providers: [
    {
      provide: QueryToken.GET_ACTIVE_SEED,
      useClass: GetActiveSeedQuery,
    },
    {
      provide: CommandToken.UPDATE_CLIENT_SEED,
      useClass: UpdateClientSeedCommand,
    },
    {
      provide: CommandToken.ROTATE_SEED,
      useClass: RotateSeedCommand,
    },
  ],
})
export class SeedModule {}
