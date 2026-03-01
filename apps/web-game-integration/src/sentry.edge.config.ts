import * as Sentry from '@sentry/nextjs';

Sentry.init({
  enabled: ['stage', 'production'].includes(process.env.NODE_ENV),
  environment: process.env.NODE_ENV,
  release: process.env.SENTRY_RELEASE,
  dsn: 'https://9014c46197075d16ab635d5a927b2dc9@o4510260527693824.ingest.de.sentry.io/4510266894123088',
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
