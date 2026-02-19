import IORedis from 'ioredis';
import { appConfig } from './app.config';

export const redisConnection = new IORedis({
  host: appConfig.redis.host,
  port: appConfig.redis.port,
  password: appConfig.redis.password,
  maxRetriesPerRequest: null,
});
