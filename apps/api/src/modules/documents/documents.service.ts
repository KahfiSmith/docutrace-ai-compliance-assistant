import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@repo/database';
import { StorageService } from '../storage/storage.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES, DocumentStatus } from '@repo/shared';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @InjectQueue(QUEUE_NAMES.DOCUMENT_PROCESSING)
    private readonly documentQueue: Queue,
  ) {}

  async upload(params: {
    organizationId: string;
    userId: string;
    file: Express.Multer.File;
    title?: string;
  }) {
    const storageKey = this.storage.generateKey(
      params.organizationId,
      params.file.originalname,
    );

    await this.storage.upload({
      key: storageKey,
      body: params.file.buffer,
      contentType: params.file.mimetype,
    });

    const document = await this.prisma.document.create({
      data: {
        organizationId: params.organizationId,
        uploadedById: params.userId,
        title: params.title || params.file.originalname,
        fileName: params.file.originalname,
        fileType: params.file.mimetype,
        fileSize: params.file.size,
        storageKey,
        status: DocumentStatus.UPLOADED,
      },
      select: {
        id: true,
        title: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        status: true,
        createdAt: true,
      },
    });

    await this.documentQueue.add('process-document', {
      documentId: document.id,
      organizationId: params.organizationId,
    });

    return {
      success: true,
      data: document,
    };
  }

  async findAll(params: {
    organizationId: string;
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }) {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      organizationId: params.organizationId,
    };

    if (params.status) {
      where.status = params.status;
    }

    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { fileName: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [documents, total] = await Promise.all([
      this.prisma.document.findMany({
        where,
        select: {
          id: true,
          title: true,
          fileName: true,
          fileType: true,
          fileSize: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.document.count({ where }),
    ]);

    return {
      success: true,
      data: documents,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(params: { id: string; organizationId: string }) {
    const document = await this.prisma.document.findFirst({
      where: {
        id: params.id,
        organizationId: params.organizationId,
      },
      select: {
        id: true,
        title: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        status: true,
        errorMessage: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!document) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Document not found',
      });
    }

    return {
      success: true,
      data: document,
    };
  }

  async getDownloadUrl(params: { id: string; organizationId: string }) {
    const document = await this.prisma.document.findFirst({
      where: {
        id: params.id,
        organizationId: params.organizationId,
      },
    });

    if (!document) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Document not found',
      });
    }

    const url = await this.storage.getSignedDownloadUrl(document.storageKey);

    return {
      success: true,
      data: { url },
    };
  }

  async remove(params: { id: string; organizationId: string }) {
    const document = await this.prisma.document.findFirst({
      where: {
        id: params.id,
        organizationId: params.organizationId,
      },
    });

    if (!document) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Document not found',
      });
    }

    await this.storage.delete(document.storageKey);

    await this.prisma.document.delete({
      where: { id: params.id },
    });

    return {
      success: true,
      data: { deleted: true },
    };
  }
}
