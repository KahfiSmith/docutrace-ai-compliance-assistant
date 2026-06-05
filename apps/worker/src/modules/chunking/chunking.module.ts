import { Global, Module } from '@nestjs/common';
import { ChunkingService } from './chunking.service';

@Global()
@Module({
  providers: [ChunkingService],
  exports: [ChunkingService],
})
export class ChunkingModule {}
