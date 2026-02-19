/* eslint-disable */

module.exports = async function () {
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

  // Stop fake legacy server
  if (globalThis.__FAKE_LEGACY_SERVER__) {
    console.log('Stopping fake legacy server...');
    try {
      await globalThis.__FAKE_LEGACY_SERVER__.stop();
      console.log('Fake legacy server stopped');
    } catch (error) {
      console.error('Error stopping fake legacy server:', error);
    }
  }
};
