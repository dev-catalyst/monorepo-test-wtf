import { HttpModule, HttpService } from '@nestjs/axios';
import { Logger, Module, OnApplicationBootstrap } from '@nestjs/common';
import { ClsModule } from 'nestjs-cls';

import { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { randomUUID } from 'crypto';
import { Request } from 'express';

import { CommonModule } from './common/common.module';
import { MerchantGuard } from './common/infrastructure/guards/merchant.guard';
import { LoggingHelper } from './common/infrastructure/helpers/logging.helper';
import { LoggingInterceptor } from './common/infrastructure/interceptors/logging.interceptor';
import { SecurityService } from './common/infrastructure/services/security.service';
import { SwaggerService } from './common/infrastructure/services/swagger.service';
import { GameModule } from './game/game.module';
import { MerchantModule } from './merchant/merchant.module';
import { TransactionModule } from './transaction/transaction.module';

@Module({
  imports: [
    HttpModule,
    CommonModule,
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
        idGenerator: (req: Request): string => {
          const requestId = req.headers['x-request-id'];
          const merchantId = req.headers['x-merchant-id'];
          if (typeof merchantId === 'string') {
            return typeof requestId === 'string' ? requestId : merchantId;
          } else {
            return typeof requestId === 'string' ? requestId : randomUUID();
          }
        },
      },
    }),
    GameModule,
    MerchantModule,
    TransactionModule,
  ],
  controllers: [],
  providers: [
    LoggingInterceptor,
    SecurityService,
    SwaggerService,
    MerchantGuard,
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
