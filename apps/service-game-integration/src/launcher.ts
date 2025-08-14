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

import { LoggingInterceptor, SwaggerService } from '@fanplay/shared';

import { AppModule } from './app.module';

const env = process.env;

export default class Launcher {
  private app!: NestExpressApplication;
  private readonly logger: LoggerService;
  private readonly options: NestApplicationOptions;

  constructor(logger: LoggerService) {
    this.logger = logger;
    this.options = this._nestOptions();
  }

  get application() {
    return this.app;
  }

  async init(): Promise<void> {
    this.app = await NestFactory.create<NestExpressApplication>(
      AppModule,
      this.options,
    );

    this.initMiddleware();
    this.initSwagger();

    const port = env.GAME_INTEGRATION_HTTP_PORT || 3000;
    await this.app.startAllMicroservices();
    await this.app.listen(port);
  }

  initMiddleware(): void {
    const configService = this.app.get(ConfigService);

    this.app.setGlobalPrefix('api', {
      exclude: [
        {
          path: 'health',
          method: RequestMethod.GET,
        },
      ],
    });
    this.app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: false,
      }),
    );
    this.app.enableCors(configService.get('app.cors'));
    this.app.useGlobalInterceptors(this.app.get(LoggingInterceptor));

    // Increase the limit of the request body
    this.app.use(json({ limit: '50mb' }));
    this.app.use(
      urlencoded({
        limit: '50mb',
        extended: true,
      }),
    );
  }

  initSwagger(): void {
    const swaggerService = this.app.get(SwaggerService);

    swaggerService.init(this.app, {
      title: 'WTF Game Integration API',
      description: 'API for WTF Game Integration Service',
      version: '1.0',
    });
  }

  private _nestOptions() {
    const nestOptions: NestApplicationOptions = {
      logger: this.logger,
    };
    return nestOptions;
  }
}
