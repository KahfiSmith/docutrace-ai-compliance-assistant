import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@repo/database';
import { AuditStatus, QUEUE_NAMES } from '@repo/shared';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { CreateAuditDto } from './dto';

@Injectable()
export class AuditsService {
  private readonly logger = new Logger(AuditsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.AUDIT_GENERATION)
    private readonly auditQueue: Queue,
  ) {}

  async create(
    userId: string,
    organizationId: string,
    dto: CreateAuditDto,
  ) {
    const audit = await this.prisma.audit.create({
      data: {
        organizationId,
        createdById: userId,
        title: dto.title,
        description: dto.description,
        framework: dto.framework,
        status: AuditStatus.DRAFT,
      },
      select: {
        id: true,
        title: true,
        framework: true,
        status: true,
        createdAt: true,
      },
    });

    await this.auditQueue.add('generate-audit', {
      auditId: audit.id,
      organizationId,
      documentIds: dto.documentIds,
    });

    await this.prisma.audit.update({
      where: { id: audit.id },
      data: { status: AuditStatus.PROCESSING },
    });

    return {
      success: true,
      data: { ...audit, status: AuditStatus.PROCESSING },
    };
  }

  async findAll(organizationId: string) {
    const audits = await this.prisma.audit.findMany({
      where: { organizationId },
      select: {
        id: true,
        title: true,
        description: true,
        framework: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { items: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: audits.map((a) => ({
        ...a,
        itemsCount: a._count.items,
        _count: undefined,
      })),
    };
  }

  async findOne(params: { id: string; organizationId: string }) {
    const audit = await this.prisma.audit.findFirst({
      where: {
        id: params.id,
        organizationId: params.organizationId,
      },
      include: {
        items: {
          select: {
            id: true,
            title: true,
            description: true,
            status: true,
            evidence: true,
            recommendation: true,
            citations: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!audit) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Audit not found',
      });
    }

    return {
      success: true,
      data: audit,
    };
  }
}
