import { HttpModule, HttpService } from '@nestjs/axios';
import { Logger, Module, OnApplicationBootstrap } from '@nestjs/common';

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

@Module({
  imports: [
    HttpModule,
    CommonModule,
    GameDifficultyModule,
    JackpotModule,
    GameRoundModule,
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
