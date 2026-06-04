import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '@repo/database';
import { OrganizationRole } from '@repo/shared';
import { CreateOrganizationDto } from './dto';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string) {
    const memberships = await this.prisma.organizationMember.findMany({
      where: { userId },
      select: {
        role: true,
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            createdAt: true,
          },
        },
      },
    });

    return {
      success: true,
      data: memberships.map((m) => ({
        ...m.organization,
        role: m.role,
      })),
    };
  }

  async create(userId: string, dto: CreateOrganizationDto) {
    const slug = this.generateSlug(dto.name);

    const existing = await this.prisma.organization.findUnique({
      where: { slug },
    });

    if (existing) {
      throw new ConflictException({
        code: 'VALIDATION_ERROR',
        message: 'Organization with this name already exists',
      });
    }

    const organization = await this.prisma.organization.create({
      data: {
        name: dto.name,
        slug,
        members: {
          create: {
            userId,
            role: OrganizationRole.OWNER,
          },
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      data: organization,
    };
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .concat('-', Math.random().toString(36).substring(2, 8));
  }
}
