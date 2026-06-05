import { Injectable, Logger } from '@nestjs/common';

export interface Chunk {
  content: string;
  chunkIndex: number;
  pageNumber?: number;
  tokenCount: number;
}

@Injectable()
export class ChunkingService {
  private readonly logger = new Logger(ChunkingService.name);

  private readonly chunkSize = 1000;
  private readonly chunkOverlap = 200;

  chunk(text: string, pages: Array<{ pageNumber: number; text: string }>): Chunk[] {
    this.logger.log(`Chunking text of length: ${text.length}`);

    const chunks: Chunk[] = [];
    let chunkIndex = 0;

    if (pages.length > 1) {
      for (const page of pages) {
        const pageChunks = this.chunkText(page.text);
        for (const content of pageChunks) {
          chunks.push({
            content,
            chunkIndex,
            pageNumber: page.pageNumber,
            tokenCount: this.estimateTokens(content),
          });
          chunkIndex++;
        }
      }
    } else {
      const textChunks = this.chunkText(text);
      for (const content of textChunks) {
        chunks.push({
          content,
          chunkIndex,
          pageNumber: 1,
          tokenCount: this.estimateTokens(content),
        });
        chunkIndex++;
      }
    }

    this.logger.log(`Created ${chunks.length} chunks`);
    return chunks;
  }

  private chunkText(text: string): string[] {
    const sentences = text.replace(/([.!?])\s+/g, '$1\n').split('\n').filter((s) => s.trim().length > 0);
    const chunks: string[] = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      if (currentChunk.length + sentence.length > this.chunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        const words = currentChunk.split(' ');
        const overlapWords = words.slice(-Math.floor(this.chunkOverlap / 5));
        currentChunk = overlapWords.join(' ') + ' ' + sentence;
      } else {
        currentChunk += (currentChunk ? ' ' : '') + sentence;
      }
    }

    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }

    return chunks.filter((c) => c.length > 50);
  }

  private estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }
}
