import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import Redis from 'ioredis';

import { DIToken } from '../../di-tokens';

@Global()
@Module({
  providers: [
    {
      provide: DIToken.REDIS_CLIENT,
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('RedisModule');
        const redisUrl = configService.get<string>('RGS_REDIS_URL');

        if (!redisUrl) {
          logger.error('RGS_REDIS_URL is not configured');
          throw new Error(
            'Redis configuration error: RGS_REDIS_URL environment variable is required',
          );
        }

        logger.log(
          `Connecting to Redis at ${redisUrl.replace(/\/\/.*@/, '//***@')}`,
        );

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
          logger.error('Redis connection error:', err.message);
        });

        redis.on('close', () => {
          logger.warn('Redis connection closed');
        });

        redis.on('reconnecting', (delay: any) => {
          logger.log(`Redis client reconnecting in ${delay}ms`);
        });

        return redis;
      },
      inject: [ConfigService],
    },
  ],
  exports: [DIToken.REDIS_CLIENT],
})
export class RedisModule {}
