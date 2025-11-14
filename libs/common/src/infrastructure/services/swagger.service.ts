import { Injectable } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

@Injectable()
export class SwaggerService {
  init(
    app: NestExpressApplication,
    { title, description, version } = {
      title: 'WTF API',
      description: 'API',
      version: '1.0',
    },
  ) {
    const options = new DocumentBuilder()
      .setTitle(title)
      .setDescription(description)
      .setVersion(version)
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, options, {
      deepScanRoutes: true,
    });
    SwaggerModule.setup('api/docs', app, document, {
      jsonDocumentUrl: 'api/docs/json',
      yamlDocumentUrl: 'api/docs/yaml',
    });
  }
}
