import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { createKeyv } from '@keyv/redis';

@Module({
  imports: [
    CacheModule.registerAsync({
      useFactory: () => {
        return {
          stores: [
            createKeyv({
              url: process.env.REDIS_URL || 'redis://localhost:6379',
            }),
          ],
          ttl: 60 * 1000,
        };
      },
    }),
  ],
  exports: [CacheModule],
})
export class RedisCacheModule {}
