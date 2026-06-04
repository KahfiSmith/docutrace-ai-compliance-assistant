import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface CurrentOrganizationPayload {
  id: string;
  name: string;
  slug: string;
  role: string;
}

export const CurrentOrganization = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): CurrentOrganizationPayload => {
    const request = ctx.switchToHttp().getRequest();
    return request.organization;
  },
);
