import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { JwtPayload } from 'jsonwebtoken';
import type { AuthenticatedRequest } from './supabase-jwt.guard';

export const User = createParamDecorator(
  (data: keyof JwtPayload | undefined, ctx: ExecutionContext): unknown => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return data ? request.user?.[data] : request.user;
  },
);
