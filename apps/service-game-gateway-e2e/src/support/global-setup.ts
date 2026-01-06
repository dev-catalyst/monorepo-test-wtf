import { waitForPortOpen } from '@nx/node/utils';

import { fakeAggregatorServer } from './fake-aggregator-server';

/* eslint-disable */
var __TEARDOWN_MESSAGE__: string;

module.exports = async function () {
  // Start services that that the app needs to run (e.g. database, docker-compose, etc.).
  console.log('\nSetting up...\n');

  // Start fake aggregator server for E2E testing
  console.log('Starting fake aggregator server...');
  try {
    await fakeAggregatorServer.start();
    console.log(
      `Fake aggregator server started on port ${fakeAggregatorServer.getPort()}`,
    );

    // Store reference for teardown
    globalThis.__FAKE_AGGREGATOR_SERVER__ = fakeAggregatorServer;
  } catch (error) {
    console.error('Failed to start fake aggregator server:', error);
    throw error;
  }

  const host = process.env.HOST ?? 'localhost';
  const port = process.env.GAME_GATEWAY_HTTP_PORT
    ? Number(process.env.GAME_GATEWAY_HTTP_PORT)
    : 3000;
  await waitForPortOpen(port, { host });

  // Hint: Use `globalThis` to pass variables to global teardown.
  globalThis.__TEARDOWN_MESSAGE__ = '\nTearing down...\n';
};
