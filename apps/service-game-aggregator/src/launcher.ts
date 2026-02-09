import {
  LoggerService,
  NestApplicationOptions,
  RequestMethod,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';

import { json, urlencoded } from 'express';

import { SwaggerService, getKafkaConfig } from '@wtfstudios/common';

import { AppModule } from './app.module';
import { ServiceToken } from './common/di-tokens';
import type { IShutdownCacheService } from './shutdown/application/boundaries/shutdown-cache-service.interface';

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
    await this.initShutdownCache();

    const port = env.GAME_AGGREGATOR_HTTP_PORT || 1180;
    this._app.enableShutdownHooks();
    await this._app.startAllMicroservices();
    await this._app.listen(port);
  }

  initMiddleware(): void {
    const configService = this._app.get(ConfigService);

    this._app.connectMicroservice(getKafkaConfig(configService));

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

  async initShutdownCache(): Promise<void> {
    try {
      this._logger.log('Initializing shutdown cache from database...');
      const shutdownCacheService = this._app.get<IShutdownCacheService>(
        ServiceToken.SHUTDOWN_CACHE,
      );
      await shutdownCacheService.syncFromDatabase();
      this._logger.log('Shutdown cache initialized successfully');
    } catch (error) {
      this._logger.error('Failed to initialize shutdown cache:', error);
      throw error;
    }
  }

  private _nestOptions() {
    const nestOptions: NestApplicationOptions = {
      logger: this._logger,
    };
    return nestOptions;
  }
}
