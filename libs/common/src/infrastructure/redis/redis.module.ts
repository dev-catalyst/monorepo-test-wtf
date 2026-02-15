import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import Redis from 'ioredis';

export const REDIS_CLIENT_TOKEN = 'REDIS_CLIENT';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT_TOKEN,
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('RedisModule');
        const redisUrl = configService.get<string>('RGS_REDIS_URL');

        if (!redisUrl) {
          logger.error('RGS_REDIS_URL is not configured');
          throw new Error(
            'Redis configuration error: RGS_REDIS_URL environment variable is required',
          );
        }

        logger.log('Connecting to Redis...');

        const redis = new Redis(redisUrl, {
          retryStrategy: (times) => {
            const delay = Math.min(times * 50, 2000);
            logger.warn(
              `Redis connection attempt ${times} failed. Retrying in ${delay}ms...`,
            );
            return delay;
          },
          maxRetriesPerRequest: 3,
        });

        redis.on('connect', () => {
          logger.log('Redis client connected successfully');
        });

        redis.on('ready', () => {
          logger.log('Redis client is ready to accept commands');
        });

        redis.on('error', (err) => {
          logger.error('Redis connection error', err.stack || err.message);
        });

        redis.on('close', () => {
          logger.warn('Redis connection closed');
        });

        redis.on('reconnecting', (delay: number) => {
          logger.log(`Redis client reconnecting in ${delay}ms`);
        });

        return redis;
      },
      inject: [ConfigService],
    },
  ],
  exports: [REDIS_CLIENT_TOKEN],
})
export class RedisModule {}
