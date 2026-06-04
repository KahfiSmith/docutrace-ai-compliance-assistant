import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import {
  CurrentUser,
  CurrentUserPayload,
  CurrentOrganization,
  CurrentOrganizationPayload,
} from '../../common/decorators';

@Controller('reports')
@UseGuards(JwtAuthGuard, OrganizationGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  async create(
    @CurrentUser() user: CurrentUserPayload,
    @CurrentOrganization() org: CurrentOrganizationPayload,
    @Body() dto: CreateReportDto,
  ) {
    return this.reportsService.create(user.id, org.id, dto);
  }

  @Get()
  async findAll(
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.reportsService.findAll(org.id);
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.reportsService.findOne({
      id,
      organizationId: org.id,
    });
  }
}
