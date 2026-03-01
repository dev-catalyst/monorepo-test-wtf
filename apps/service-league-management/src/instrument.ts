// Import with `const Sentry = require("@sentry/nestjs");` if you are using CJS
import * as Sentry from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

Sentry.init({
  enabled: ['stage', 'production'].includes(process.env.NODE_ENV!),
  environment: process.env.NODE_ENV,
  release: process.env.SENTRY_RELEASE,
  dsn: 'https://ec7d0e941ed3db2d8786818a0b95e120@o4510260527693824.ingest.de.sentry.io/4510266776223824',
  integrations: [nodeProfilingIntegration()],
  // Tracing
  tracesSampleRate: 0.1, //  Capture 10% of the transactions
  // Set sampling rate for profiling - this is evaluated only once per SDK.init call
  profileSessionSampleRate: 1.0,
  // Trace lifecycle automatically enables profiling during active traces
  profileLifecycle: 'trace',
  // Setting this option to false will prevent sending default PII data to Sentry.
  // For example, automatic IP address collection on events
  sendDefaultPii: false,
});
