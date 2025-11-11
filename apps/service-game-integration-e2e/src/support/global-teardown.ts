module.exports = async function () {
  // Put clean up logic here (e.g. stopping services, docker-compose, etc.).
  // Hint: `globalThis` is shared between setup and teardown.
  console.log(globalThis.__TEARDOWN_MESSAGE__);

  // Stop fake merchant server
  if (globalThis.__FAKE_MERCHANT_SERVER__) {
    console.log('Stopping fake merchant server...');
    try {
      await globalThis.__FAKE_MERCHANT_SERVER__.stop();
      console.log('Fake merchant server stopped');
    } catch (error) {
      console.error('Error stopping fake merchant server:', error);
    }
  }

  // Optionally kill the game integration service port
  // const port = process.env.GAME_INTEGRATION_HTTP_PORT
  //   ? Number(process.env.GAME_INTEGRATION_HTTP_PORT)
  //   : 3000;
  // await killPort(port);
};
