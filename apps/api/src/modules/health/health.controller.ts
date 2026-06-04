import { Controller, Get, UseGuards } from '@nestjs/common';
import { CacheTTL } from '@nestjs/cache-manager';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';

@Controller('health')
export class HealthController {
  @Get()
  @CacheTTL(30000)
  check() {
    return {
      success: true,
      data: {
        status: 'ok',
        service: 'api',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
