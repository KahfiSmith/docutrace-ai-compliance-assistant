import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { AuditsService } from './audits.service';
import { CreateAuditDto } from './dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import {
  CurrentUser,
  CurrentUserPayload,
  CurrentOrganization,
  CurrentOrganizationPayload,
} from '../../common/decorators';

@Controller('audits')
@UseGuards(JwtAuthGuard, OrganizationGuard)
export class AuditsController {
  constructor(private readonly auditsService: AuditsService) {}

  @Post()
  async create(
    @CurrentUser() user: CurrentUserPayload,
    @CurrentOrganization() org: CurrentOrganizationPayload,
    @Body() dto: CreateAuditDto,
  ) {
    return this.auditsService.create(user.id, org.id, dto);
  }

  @Get()
  async findAll(
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.auditsService.findAll(org.id);
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.auditsService.findOne({
      id,
      organizationId: org.id,
    });
  }
}
