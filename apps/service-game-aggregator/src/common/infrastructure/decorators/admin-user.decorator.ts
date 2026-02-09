import { ExecutionContext, createParamDecorator } from '@nestjs/common';

export interface AdminUserContext {
  userId: string;
  apiKey?: string;
}

export const AdminUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): AdminUserContext => {
    const request = ctx.switchToHttp().getRequest();
    return request.adminUser || { userId: 'admin' };
  },
);
