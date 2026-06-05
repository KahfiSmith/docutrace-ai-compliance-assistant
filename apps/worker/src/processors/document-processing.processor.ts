import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '@repo/database';
import { QUEUE_NAMES, DocumentStatus } from '@repo/shared';
import { StorageService } from '../modules/storage/storage.service';
import { ParserService } from '../modules/parser/parser.service';
import { ChunkingService } from '../modules/chunking/chunking.service';
import { EmbeddingsService } from '../modules/embeddings/embeddings.service';

interface DocumentProcessingJobData {
  documentId: string;
  organizationId: string;
}

@Processor(QUEUE_NAMES.DOCUMENT_PROCESSING)
export class DocumentProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(DocumentProcessingProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly parser: ParserService,
    private readonly chunking: ChunkingService,
    private readonly embeddings: EmbeddingsService,
  ) {
    super();
  }

  async process(job: Job<DocumentProcessingJobData>) {
    const { documentId, organizationId } = job.data;
    this.logger.log(`Processing document: ${documentId}`);

    try {
      await this.prisma.document.update({
        where: { id: documentId },
        data: { status: DocumentStatus.PROCESSING },
      });

      const document = await this.prisma.document.findUnique({
        where: { id: documentId },
      });

      if (!document) {
        throw new Error(`Document not found: ${documentId}`);
      }

      this.logger.log(`Downloading document from storage: ${document.storageKey}`);
      const fileBuffer = await this.storage.download(document.storageKey);

      this.logger.log(`Parsing document: ${document.fileType}`);
      const parsed = await this.parser.parse(fileBuffer, document.fileType);

      await this.prisma.document.update({
        where: { id: documentId },
        data: { status: DocumentStatus.INDEXING },
      });

      this.logger.log('Chunking document text');
      const chunks = this.chunking.chunk(parsed.text, parsed.pages);

      this.logger.log(`Generating embeddings for ${chunks.length} chunks`);
      const texts = chunks.map((c) => c.content);
      const embeddingVectors = await this.embeddings.generate(texts);

      this.logger.log('Storing chunks with embeddings');
      await this.prisma.documentChunk.createMany({
        data: chunks.map((chunk, index) => ({
          organizationId,
          documentId,
          content: chunk.content,
          pageNumber: chunk.pageNumber,
          chunkIndex: chunk.chunkIndex,
          tokenCount: chunk.tokenCount,
          embedding: `[${embeddingVectors[index].join(',')}]`,
        })),
      });

      await this.prisma.document.update({
        where: { id: documentId },
        data: { status: DocumentStatus.READY },
      });

      this.logger.log(`Document processing complete: ${documentId}`);
      return { success: true, documentId, chunksCount: chunks.length };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Document processing failed: ${errorMessage}`);

      await this.prisma.document.update({
        where: { id: documentId },
        data: {
          status: DocumentStatus.FAILED,
          errorMessage,
        },
      });

      throw error;
    }
  }
}
