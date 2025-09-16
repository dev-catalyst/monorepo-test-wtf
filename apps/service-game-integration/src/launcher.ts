import {
  LoggerService,
  NestApplicationOptions,
  RequestMethod,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { ServerKafka } from '@nestjs/microservices';
import { NestExpressApplication } from '@nestjs/platform-express';

import { json, urlencoded } from 'express';
import { Partitioners } from 'kafkajs';
import os from 'os';

import { AppModule } from './app.module';
import { LoggingInterceptor } from './common/infrastructure/interceptors/logging.interceptor';
import { SwaggerService } from './common/infrastructure/services/swagger.service';

const env = process.env;

export default class Launcher {
  private _app!: NestExpressApplication;
  private readonly _logger: LoggerService;
  private readonly _options: NestApplicationOptions;

  constructor(logger: LoggerService) {
    this._logger = logger;
    this._options = this._nestOptions();
  }

  get application() {
    return this._app;
  }

  async init(): Promise<void> {
    this._app = await NestFactory.create<NestExpressApplication>(
      AppModule,
      this._options,
    );

    this.initMiddleware();
    this.initSwagger();

    const port = env.GAME_INTEGRATION_HTTP_PORT || 3000;
    await this._app.startAllMicroservices();
    await this._app.listen(port);
  }

  initMiddleware(): void {
    const configService = this._app.get(ConfigService);
    const hostName = os.hostname().split('-').pop();

    this._app.connectMicroservice({
      strategy: new ServerKafka({
        producer: {
          createPartitioner: Partitioners.DefaultPartitioner,
        },
        client: {
          brokers: configService.get<string>('KAFKA_BROKERS').split(','),
          clientId:
            configService.get<string>('KAFKA_GROUP_ID') + '-' + hostName,
          requestTimeout:
            configService.get<number>('KAFKA_REQUEST_TIMEOUT') || 30000,
        },
        consumer: {
          groupId: configService.get<string>('KAFKA_GROUP_ID'),
          sessionTimeout:
            configService.get<number>('KAFKA_SESSION_TIMEOUT') || 30000,
          heartbeatInterval:
            configService.get<number>('KAFKA_HEARTBEAT_INTERVAL') || 3000,
          rebalanceTimeout:
            configService.get<number>('KAFKA_REBALANCE_TIMEOUT') || 60000,
          retry: {
            retries: configService.get<number>('KAFKA_MAX_RETRIES') || 5,
            maxRetryTime:
              configService.get<number>('KAFKA_MAX_RETRY_TIME') || 30000,
          },
        },
      }),
    });

    this._app.setGlobalPrefix('api', {
      exclude: [
        {
          path: 'health',
          method: RequestMethod.GET,
        },
      ],
    });
    this._app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: false,
      }),
    );
    this._app.enableCors(configService.get('app.cors'));
    this._app.useGlobalInterceptors(this._app.get(LoggingInterceptor));

    // Increase the limit of the request body
    this._app.use(json({ limit: '50mb' }));
    this._app.use(
      urlencoded({
        limit: '50mb',
        extended: true,
      }),
    );
  }

  initSwagger(): void {
    const swaggerService = this._app.get(SwaggerService);

    swaggerService.init(this._app, {
      title: 'WTF Game Integration API',
      description: 'API for WTF Game Integration Service',
      version: '1.0',
    });
  }

  private _nestOptions() {
    const nestOptions: NestApplicationOptions = {
      logger: this._logger,
    };
    return nestOptions;
  }
}
