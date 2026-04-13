import { HttpModule, HttpService } from '@nestjs/axios';
import { BullModule } from '@nestjs/bullmq';
import { Logger, Module, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { SentryModule } from '@sentry/nestjs/setup';
import { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import {
  LoggingHelper,
  SecurityService,
  SwaggerService,
} from '@wtfstudios/common';

import { CommonModule } from './common/common.module';
import { GameDifficultyModule } from './game-difficulty/game-difficulty.module';
import { GameRoundModule } from './game-round/game-round.module';
import { JackpotModule } from './jackpot-pool/jackpot.module';
import { LiveLeagueRoundModule } from './live-league-round/live-league-round.module';
import { RaffleModule } from './raffle/raffle.module';

@Module({
  imports: [
    SentryModule.forRoot(),
    HttpModule,
    BullModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        connection: {
          url: configService.get<string>('RGS_REDIS_URL'),
        },
      }),
      inject: [ConfigService],
    }),
    CommonModule,
    GameDifficultyModule,
    JackpotModule,
    GameRoundModule,
    LiveLeagueRoundModule,
    RaffleModule,
  ],
  providers: [SwaggerService],
})
export class AppModule implements OnApplicationBootstrap {
  private readonly _logger = new Logger(AppModule.name);

  constructor(
    private readonly _httpService: HttpService,
    private readonly _securityService: SecurityService,
  ) {}

  onApplicationBootstrap(): void {
    const loggingHelper = new LoggingHelper({
      logger: this._logger,
      securityService: this._securityService,
    });

    // Intercept Axios request & response
    this._httpService.axiosRef.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (config.method && config.url) {
          loggingHelper.logHttpRequestEgress(
            {
              method: config.method,
              path: config.url,
            },
            {
              headers: config.headers,
              body: config.data,
              params: config.params,
            },
          );
        }

        return config;
      },
    );

    this._httpService.axiosRef.interceptors.response.use(
      (response: AxiosResponse) => {
        if (response.config.method && response.config.url) {
          loggingHelper.logHttpResponse(
            {
              method: response.config.method,
              path: response.config.url,
            },
            {
              status: response.status,
              statusText: response.statusText,
              data: response.data,
            },
          );
        }
        return response;
      },
    );
  }
}
