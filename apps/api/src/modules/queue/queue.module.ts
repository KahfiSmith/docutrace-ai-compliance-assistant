import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAMES } from '@repo/shared';

@Global()
@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
      },
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.DOCUMENT_PROCESSING },
      { name: QUEUE_NAMES.EMBEDDING_GENERATION },
      { name: QUEUE_NAMES.AUDIT_GENERATION },
      { name: QUEUE_NAMES.REPORT_GENERATION },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}
