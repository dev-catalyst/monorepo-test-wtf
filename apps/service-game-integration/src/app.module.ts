import { HttpModule, HttpService } from '@nestjs/axios';
import { Logger, Module, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClsModule } from 'nestjs-cls';

import { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { randomUUID } from 'crypto';
import { Request } from 'express';

import { DatabaseClientModule } from '@fanplay/db-client';
import { LoggingHelper, SecurityService, SharedModule } from '@fanplay/shared';

import { GameModule } from './game/game.module';

@Module({
  imports: [
    HttpModule,
    ConfigModule.forRoot(),
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
        idGenerator: (req: Request) => {
          const requestId = req.headers['x-request-id'];
          return typeof requestId === 'string' ? requestId : randomUUID();
        },
      },
    }),
    DatabaseClientModule,
    SharedModule,
    GameModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements OnApplicationBootstrap {
  private readonly logger = new Logger(AppModule.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly securityService: SecurityService,
  ) {}

  onApplicationBootstrap(): void {
    const loggingHelper = new LoggingHelper({
      logger: this.logger,
      securityService: this.securityService,
    });

    // Intercept Axios request & response
    this.httpService.axiosRef.interceptors.request.use(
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

    this.httpService.axiosRef.interceptors.response.use(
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
