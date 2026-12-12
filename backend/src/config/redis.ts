import IORedis from 'ioredis';
import { env } from './env';

let redisInstance: IORedis | null = null;

export function getRedisConnection(): IORedis {
  if (!redisInstance) {
    redisInstance = new IORedis(env.redisUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
    redisInstance.on('error', (err) => {
      if (env.nodeEnv !== 'test') {
        console.warn('[Redis] connection notice:', err.message);
      }
    });
  }
  return redisInstance;
}
