import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@repo/database';
import { ReportStatus, QUEUE_NAMES } from '@repo/shared';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { CreateReportDto } from './dto';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.REPORT_GENERATION)
    private readonly reportQueue: Queue,
  ) {}

  async create(
    userId: string,
    organizationId: string,
    dto: CreateReportDto,
  ) {
    const audit = await this.prisma.audit.findFirst({
      where: {
        id: dto.auditId,
        organizationId,
      },
    });

    if (!audit) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Audit not found',
      });
    }

    const report = await this.prisma.report.create({
      data: {
        organizationId,
        createdById: userId,
        auditId: dto.auditId,
        title: dto.title,
        status: ReportStatus.DRAFT,
      },
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
      },
    });

    await this.reportQueue.add('generate-report', {
      reportId: report.id,
      organizationId,
      auditId: dto.auditId,
    });

    await this.prisma.report.update({
      where: { id: report.id },
      data: { status: ReportStatus.PROCESSING },
    });

    return {
      success: true,
      data: { ...report, status: ReportStatus.PROCESSING },
    };
  }

  async findAll(organizationId: string) {
    const reports = await this.prisma.report.findMany({
      where: { organizationId },
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        audit: {
          select: {
            id: true,
            title: true,
            framework: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: reports,
    };
  }

  async findOne(params: { id: string; organizationId: string }) {
    const report = await this.prisma.report.findFirst({
      where: {
        id: params.id,
        organizationId: params.organizationId,
      },
      include: {
        audit: {
          select: {
            id: true,
            title: true,
            framework: true,
          },
        },
      },
    });

    if (!report) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Report not found',
      });
    }

    return {
      success: true,
      data: report,
    };
  }
}
