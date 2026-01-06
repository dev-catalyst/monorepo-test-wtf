import { writeFileSync } from 'fs';
import { join } from 'path';

module.exports = async function () {
  // Put clean up logic here (e.g. stopping services, docker-compose, etc.).
  // Hint: `globalThis` is shared between setup and teardown.
  console.log(globalThis.__TEARDOWN_MESSAGE__);

  // Stop fake aggregator server
  if (globalThis.__FAKE_AGGREGATOR_SERVER__) {
    console.log('Stopping fake aggregator server...');
    try {
      await globalThis.__FAKE_AGGREGATOR_SERVER__.stop();
      console.log('Fake aggregator server stopped');
    } catch (error) {
      console.error('Error stopping fake aggregator server:', error);
    }
  }

  // Restore original .env file
  if (globalThis.__ORIGINAL_ENV__) {
    const envPath = join(__dirname, '../../../../.env');
    try {
      writeFileSync(envPath, globalThis.__ORIGINAL_ENV__);
      console.log('Restored original .env file');
    } catch (error) {
      console.error('Failed to restore .env file:', error);
    }
  }

  // Optionally kill the game gateway service port
  // const port = process.env.GAME_AGGREGATOR_HTTP_PORT
  //   ? Number(process.env.GAME_GATEWAY_HTTP_PORT)
  //   : 3000;
  // await killPort(port);
};
