import { HttpModule } from '@nestjs/axios';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { CommandToken, DIToken } from '../common/di-tokens';
import { RewardRaffleTicketsCommand } from './application/commands/reward-raffle-tickets.command';
import { SmarticoGateway } from './infrastructure/gateway/smartico.gateway';
import { RaffleProcessor } from './infrastructure/queue/raffle.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: DIToken.JOB_DISPATCHER,
    }),
    HttpModule.registerAsync({
      useFactory: (configService: ConfigService) => ({
        baseURL:
          configService.get<string>('SMARTICO_BASE_URL') ||
          'https://apis7.smartico.ai',
        timeout: 5000,
        headers: {
          Authorization: configService.get<string>('SMARTICO_TOKEN'),
          'Content-Type': 'application/json',
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    RaffleProcessor,
    {
      provide: DIToken.SMARTICO_GATEWAY,
      useClass: SmarticoGateway,
    },
    {
      provide: CommandToken.RAFFLE_REWARD_TICKETS,
      useClass: RewardRaffleTicketsCommand,
    },
  ],
  exports: [CommandToken.RAFFLE_REWARD_TICKETS],
})
export class RaffleModule {}
