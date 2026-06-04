import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@repo/database';
import { ChatRole } from '@repo/shared';
import { AiService } from '../ai/ai.service';
import { CreateChatSessionDto, SendMessageDto } from './dto';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  async createSession(
    userId: string,
    organizationId: string,
    dto: CreateChatSessionDto,
  ) {
    const session = await this.prisma.chatSession.create({
      data: {
        organizationId,
        userId,
        title: dto.title,
      },
      select: {
        id: true,
        title: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      data: session,
    };
  }

  async getSessions(organizationId: string) {
    const sessions = await this.prisma.chatSession.findMany({
      where: { organizationId },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    return {
      success: true,
      data: sessions,
    };
  }

  async getMessages(params: {
    sessionId: string;
    organizationId: string;
  }) {
    const session = await this.prisma.chatSession.findFirst({
      where: {
        id: params.sessionId,
        organizationId: params.organizationId,
      },
    });

    if (!session) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Chat session not found',
      });
    }

    const messages = await this.prisma.chatMessage.findMany({
      where: {
        chatSessionId: params.sessionId,
        organizationId: params.organizationId,
      },
      select: {
        id: true,
        role: true,
        content: true,
        citations: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    return {
      success: true,
      data: messages,
    };
  }

  async sendMessage(params: {
    sessionId: string;
    organizationId: string;
    userId: string;
    dto: SendMessageDto;
  }) {
    const session = await this.prisma.chatSession.findFirst({
      where: {
        id: params.sessionId,
        organizationId: params.organizationId,
      },
    });

    if (!session) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Chat session not found',
      });
    }

    await this.prisma.chatMessage.create({
      data: {
        organizationId: params.organizationId,
        chatSessionId: params.sessionId,
        role: ChatRole.USER,
        content: params.dto.message,
      },
    });

    this.logger.log('Generating query embedding');
    const queryEmbedding = await this.ai.generateEmbedding(params.dto.message);

    this.logger.log('Searching for relevant chunks');
    const embeddingStr = `[${queryEmbedding.join(',')}]`;

    let chunks: Array<{
      id: string;
      content: string;
      pageNumber: number | null;
      documentId: string;
      title: string;
    }>;

    if (params.dto.documentIds && params.dto.documentIds.length > 0) {
      chunks = await this.prisma.$queryRaw`
        SELECT 
          dc.id,
          dc.content,
          dc."pageNumber",
          dc."documentId",
          d.title
        FROM document_chunks dc
        JOIN documents d ON d.id = dc."documentId"
        WHERE dc."organizationId" = ${params.organizationId}
          AND dc."documentId" = ANY(${params.dto.documentIds}::text[])
          AND d.status = 'READY'
        ORDER BY dc.embedding <=> ${embeddingStr}::vector
        LIMIT 5
      `;
    } else {
      chunks = await this.prisma.$queryRaw`
        SELECT 
          dc.id,
          dc.content,
          dc."pageNumber",
          dc."documentId",
          d.title
        FROM document_chunks dc
        JOIN documents d ON d.id = dc."documentId"
        WHERE dc."organizationId" = ${params.organizationId}
          AND d.status = 'READY'
        ORDER BY dc.embedding <=> ${embeddingStr}::vector
        LIMIT 5
      `;
    }

    this.logger.log(`Found ${chunks.length} relevant chunks`);

    const context = chunks.map((chunk) => ({
      content: chunk.content,
      documentTitle: chunk.title,
      pageNumber: chunk.pageNumber || undefined,
      chunkId: chunk.id,
      documentId: chunk.documentId,
    }));

    this.logger.log('Generating answer with LLM');
    const { answer, citations } = await this.ai.generateAnswer({
      question: params.dto.message,
      context,
    });

    const assistantMessage = await this.prisma.chatMessage.create({
      data: {
        organizationId: params.organizationId,
        chatSessionId: params.sessionId,
        role: ChatRole.ASSISTANT,
        content: answer,
        citations: citations,
      },
      select: {
        id: true,
        role: true,
        content: true,
        citations: true,
        createdAt: true,
      },
    });

    await this.prisma.chatSession.update({
      where: { id: params.sessionId },
      data: { updatedAt: new Date() },
    });

    return {
      success: true,
      data: {
        message: assistantMessage,
        citations,
      },
    };
  }
}
