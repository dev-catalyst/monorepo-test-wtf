import * as Sentry from '@sentry/nextjs';

Sentry.init({
  enabled: ['stage', 'production'].includes(process.env.NODE_ENV),
  environment: process.env.NODE_ENV,
  dsn: 'https://315a5b3326ce917d648709a9347fccca@o4510260527693824.ingest.de.sentry.io/4510262573793360',
  // Setting this option to false will prevent sending default PII data to Sentry.
  // For example, automatic IP address collection on events
  sendDefaultPii: false,
  // Set tracesSampleRate to 1.0 to capture 100%
  // of transactions for tracing.
  // We recommend adjusting this value in production
  // Learn more at
  // https://docs.sentry.io/platforms/javascript/configuration/options/#traces-sample-rate
  tracesSampleRate: 0.1,
  // that it will also get attached to your source maps
});
