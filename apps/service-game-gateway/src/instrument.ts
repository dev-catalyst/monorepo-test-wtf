// Import with `const Sentry = require("@sentry/nestjs");` if you are using CJS
import * as Sentry from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

Sentry.init({
  enabled: ['stage', 'production'].includes(process.env.NODE_ENV!),
  environment: process.env.NODE_ENV,
  release: process.env.SENTRY_RELEASE,
  dsn: 'https://4a445516390d4ea2ea028486a692b8aa@o4510260527693824.ingest.de.sentry.io/4510476361859152',
  integrations: [nodeProfilingIntegration()],
  // Tracing
  tracesSampleRate: 1, //  Capture 10% of the transactions
  // Set sampling rate for profiling - this is evaluated only once per SDK.init call
  profileSessionSampleRate: 1,
  // Trace lifecycle automatically enables profiling during active traces
  profileLifecycle: 'trace',
  // Setting this option to false will prevent sending default PII data to Sentry.
  // For example, automatic IP address collection on events
  sendDefaultPii: false,
});
