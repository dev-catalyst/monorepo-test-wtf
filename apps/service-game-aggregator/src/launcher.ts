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

import {
  SwaggerService,
  getCorsConfig,
  getKafkaConfig,
  securityHeadersMiddleware,
} from '@wtfstudios/common';

import { AppModule } from './app.module';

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

    const port = env.GAME_AGGREGATOR_HTTP_PORT || 1180;
    this._app.enableShutdownHooks();
    await this._app.startAllMicroservices();
    await this._app.listen(port);
  }

  initMiddleware(): void {
    const configService = this._app.get(ConfigService);

    this._app.use(securityHeadersMiddleware());

    this._app.enableCors(getCorsConfig());

    this._app.connectMicroservice(getKafkaConfig(configService));

    // Trust proxy hops so request.ip resolves to the real client IP
    const trustProxy = configService.get<string>('TRUST_PROXY', '1');
    this._app.set('trust proxy', Number(trustProxy) || trustProxy);

    this._app.setGlobalPrefix('api', {
      exclude: [
        {
          path: 'health',
          method: RequestMethod.GET,
        },
        {
          path: 'metrics',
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

    // Increase the limit of the request body - RESOLVED
    const requestBodyLimit = env.REQUEST_BODY_LIMIT || '1mb';

    this._app.use(json({ limit: requestBodyLimit }));
    this._app.use(
      urlencoded({
        limit: requestBodyLimit,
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
