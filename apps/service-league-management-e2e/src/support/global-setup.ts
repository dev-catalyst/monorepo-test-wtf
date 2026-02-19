import { waitForPortOpen } from '@nx/node/utils';

import { fakeAggregatorServer } from './fake-aggregator-server';
import { fakeLegacyServer } from './fake-legacy-server';

/* eslint-disable */
var __TEARDOWN_MESSAGE__: string;

module.exports = async function () {
  console.log('\nSetting up...\n');

  // Start fake aggregator server
  console.log('Starting fake aggregator server...');
  try {
    await fakeAggregatorServer.start();
    console.log(
      `Fake aggregator server started on port ${fakeAggregatorServer.getPort()}`,
    );
    globalThis.__FAKE_AGGREGATOR_SERVER__ = fakeAggregatorServer;
  } catch (error) {
    console.error('Failed to start fake aggregator server:', error);
    throw error;
  }

  // Start fake legacy betting server
  console.log('Starting fake legacy server...');
  try {
    await fakeLegacyServer.start();
    console.log(
      `Fake legacy server started on port ${fakeLegacyServer.getPort()}`,
    );
    globalThis.__FAKE_LEGACY_SERVER__ = fakeLegacyServer;
  } catch (error) {
    console.error('Failed to start fake legacy server:', error);
    throw error;
  }

  // Wait for the service to be ready
  const host = process.env.HOST ?? 'localhost';
  const port = process.env.LEAGUE_MANAGEMENT_HTTP_PORT
    ? Number(process.env.LEAGUE_MANAGEMENT_HTTP_PORT)
    : 3000;
  await waitForPortOpen(port, { host });

  globalThis.__TEARDOWN_MESSAGE__ = '\nTearing down...\n';
};
