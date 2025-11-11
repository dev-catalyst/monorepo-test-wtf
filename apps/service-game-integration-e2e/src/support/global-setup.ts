import { waitForPortOpen } from '@nx/node/utils';

import { fakeMerchantServer } from './fake-merchant-server';

/* eslint-disable */
var __TEARDOWN_MESSAGE__: string;

module.exports = async function () {
  // Start services that that the app needs to run (e.g. database, docker-compose, etc.).
  console.log('\nSetting up...\n');

  const host = process.env.HOST ?? 'localhost';
  const port = process.env.GAME_INTEGRATION_HTTP_PORT
    ? Number(process.env.GAME_INTEGRATION_HTTP_PORT)
    : 3000;
  await waitForPortOpen(port, { host });

  // Start fake merchant server for E2E testing
  console.log('Starting fake merchant server...');
  try {
    await fakeMerchantServer.start();
    console.log(
      `Fake merchant server started on port ${fakeMerchantServer.getPort()}`,
    );

    // Store reference for teardown
    globalThis.__FAKE_MERCHANT_SERVER__ = fakeMerchantServer;
  } catch (error) {
    console.error('Failed to start fake merchant server:', error);
    throw error;
  }

  // Hint: Use `globalThis` to pass variables to global teardown.
  globalThis.__TEARDOWN_MESSAGE__ = '\nTearing down...\n';
};
