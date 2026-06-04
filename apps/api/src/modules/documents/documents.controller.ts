import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { UploadDocumentDto } from './dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import {
  CurrentUser,
  CurrentUserPayload,
  CurrentOrganization,
  CurrentOrganizationPayload,
} from '../../common/decorators';

@Controller('documents')
@UseGuards(JwtAuthGuard, OrganizationGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @CurrentUser() user: CurrentUserPayload,
    @CurrentOrganization() org: CurrentOrganizationPayload,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadDocumentDto,
  ) {
    return this.documentsService.upload({
      organizationId: org.id,
      userId: user.id,
      file,
      title: dto.title,
    });
  }

  @Get()
  async findAll(
    @CurrentOrganization() org: CurrentOrganizationPayload,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.documentsService.findAll({
      organizationId: org.id,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      status,
      search,
    });
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.documentsService.findOne({
      id,
      organizationId: org.id,
    });
  }

  @Get(':id/download')
  async getDownloadUrl(
    @Param('id') id: string,
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.documentsService.getDownloadUrl({
      id,
      organizationId: org.id,
    });
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.documentsService.remove({
      id,
      organizationId: org.id,
    });
  }
}
