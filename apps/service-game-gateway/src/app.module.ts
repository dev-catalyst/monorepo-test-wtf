import { HttpModule, HttpService } from '@nestjs/axios';
import { Logger, Module, OnApplicationBootstrap } from '@nestjs/common';

import { SentryModule } from '@sentry/nestjs/setup';
import { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import {
  EventHandlerService,
  LoggingHelper,
  SecurityService,
  ShutdownService,
  SwaggerService,
} from '@wtfstudios/common';

import { CommonModule } from './common/common.module';
import { RateLimitModule } from './common/rate-limit.module';
import { ShutdownModule } from './common/shutdown.module';
import { GameRoundModule } from './game-round/game-round.module';
import { SeedModule } from './seed/seed.module';
import { WalletModule } from './wallet/wallet.module';

@Module({
  imports: [
    SentryModule.forRoot(),
    HttpModule,
    CommonModule,
    ShutdownModule,
    RateLimitModule,
    WalletModule,
    GameRoundModule,
    SeedModule,
  ],
  providers: [EventHandlerService, ShutdownService, SwaggerService],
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
