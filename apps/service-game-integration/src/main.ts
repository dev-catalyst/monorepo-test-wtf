import { ConsoleLogger } from './common/infrastructure/services/console-logger.service';
import Launcher from './launcher';

async function bootstrap() {
  const logger = new ConsoleLogger().setNamespace('service-game-integration');

  try {
    logger.log('Starting Application');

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
