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

import { ApiKeyModule } from './api-key/api-key.module';
import { CommonModule } from './common/common.module';
import { AdminGuard } from './common/infrastructure/guards/admin.guard';
import { MerchantGuard } from './common/infrastructure/guards/merchant.guard';
import { ShutdownGuard } from './common/infrastructure/guards/shutdown.guard';
import { GameModule } from './game/game.module';
import { MerchantGameModule } from './merchant-game/merchant-game.module';
import { MerchantModule } from './merchant/merchant.module';
import { SecurityModule } from './security/security.module';
import { ShutdownModule } from './shutdown/shutdown.module';
import { TransactionModule } from './transaction/transaction.module';

@Module({
  imports: [
    SentryModule.forRoot(),
    HttpModule,
    ApiKeyModule,
    CommonModule,
    GameModule,
    MerchantModule,
    MerchantGameModule,
    TransactionModule,
    ShutdownModule,
    SecurityModule,
  ],
  providers: [
    EventHandlerService,
    ShutdownService,
    SwaggerService,
    MerchantGuard,
    AdminGuard,
    ShutdownGuard,
  ],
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
