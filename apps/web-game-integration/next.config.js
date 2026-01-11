const { withSentryConfig } = require('@sentry/nextjs');
const { composePlugins, withNx } = require('@nx/next');

/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const nextConfig = {
  // Use this to set Nx-specific options
  // See: https://nx.dev/recipes/next/next-config-setup
  nx: {},
  env: {
    GAME_LAUNCHER_API: process.env.NEXT_PUBLIC_GAME_LAUNCHER_API,
  },
};

const plugins = [
  // Add more Next.js plugins to this list if needed.
  withNx,
];

module.exports = withSentryConfig(composePlugins(...plugins)(nextConfig), {
  authToken: process.env.SENTRY_AUTH_TOKEN,
  org: 'wtfstudios',
  project: 'web-game-integration',

  webpack: {
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
