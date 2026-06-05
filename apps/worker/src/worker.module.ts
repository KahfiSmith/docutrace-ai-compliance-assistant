import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '@repo/database';
import { StorageModule } from './modules/storage/storage.module';
import { ParserModule } from './modules/parser/parser.module';
import { ChunkingModule } from './modules/chunking/chunking.module';
import { EmbeddingsModule } from './modules/embeddings/embeddings.module';
import { DocumentProcessingProcessor } from './processors/document-processing.processor';
import { AuditGenerationProcessor } from './processors/audit-generation.processor';
import { ReportGenerationProcessor } from './processors/report-generation.processor';
import { QUEUE_NAMES } from '@repo/shared';

@Module({
  imports: [
    ConfigModule.forRoot(),
    PrismaModule,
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
    StorageModule,
    ParserModule,
    ChunkingModule,
    EmbeddingsModule,
  ],
  providers: [
    DocumentProcessingProcessor,
    AuditGenerationProcessor,
    ReportGenerationProcessor,
  ],
})
export class WorkerModule {}
