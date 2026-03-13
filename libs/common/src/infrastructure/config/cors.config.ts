import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

export function getCorsConfig(): CorsOptions {
  // TODO: Implement dynamic CORS origin validation based on environment variables or configuration service
  // const allowedOrigins =
  //   process.env.CORS_ALLOWED_ORIGINS?.trim().split(',') || [];
  // const isDevelopment = process.env.NODE_ENV === 'development';

  return {
    origin: '*', // Allow all origins for now; replace with dynamic validation in production
    // origin: (origin, callback) => {
    //   if (!origin || isDevelopment) {
    //     callback(null, true);
    //     return;
    //   }
    //   if (allowedOrigins.includes(origin)) {
    //     callback(null, true);
    //   } else {
    //     callback(new Error('Not allowed by CORS'));
    //   }
    // },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Merchant-Id',
      'X-Timestamp',
      'X-Nonce',
      'X-Sign',
      'X-Admin-Api-Key', // Used by AdminGuard
      'X-Request-Id',
    ],
    exposedHeaders: [
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
      'X-Request-Id',
      'Retry-After',
    ],
    credentials: true,
    maxAge: 86400,
  };
}
