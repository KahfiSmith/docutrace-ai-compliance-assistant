import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateChatSessionDto, SendMessageDto } from './dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import {
  CurrentUser,
  CurrentUserPayload,
  CurrentOrganization,
  CurrentOrganizationPayload,
} from '../../common/decorators';

@Controller('chat')
@UseGuards(JwtAuthGuard, OrganizationGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('sessions')
  async createSession(
    @CurrentUser() user: CurrentUserPayload,
    @CurrentOrganization() org: CurrentOrganizationPayload,
    @Body() dto: CreateChatSessionDto,
  ) {
    return this.chatService.createSession(user.id, org.id, dto);
  }

  @Get('sessions')
  async getSessions(
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.chatService.getSessions(org.id);
  }

  @Get('sessions/:id/messages')
  async getMessages(
    @Param('id') id: string,
    @CurrentOrganization() org: CurrentOrganizationPayload,
  ) {
    return this.chatService.getMessages({
      sessionId: id,
      organizationId: org.id,
    });
  }

  @Post('sessions/:id/messages')
  async sendMessage(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
    @CurrentOrganization() org: CurrentOrganizationPayload,
    @Body() dto: SendMessageDto,
  ) {
    return this.chatService.sendMessage({
      sessionId: id,
      organizationId: org.id,
      userId: user.id,
      dto,
    });
  }
}
