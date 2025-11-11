import { ConsoleLogger } from '@wtfstudios/common';

import './instrument.ts';
import Launcher from './launcher';

async function bootstrap() {
  const logger = new ConsoleLogger().setNamespace('service-game-integration');

  try {
    logger.log(`Starting Application: [env: ${process.env.NODE_ENV}]`);

    const launcher = new Launcher(logger);
    await launcher.init();

    logger.log(
      `Application is running on: ${await launcher.application.getUrl()}`,
    );
  } catch (error) {
    logger.error('Error during application initialization', error);
    throw error;
  }
}

bootstrap();
