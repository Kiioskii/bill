import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import * as jwt from 'jsonwebtoken';

export type AuthenticatedRequest = Request & { user?: jwt.JwtPayload };

@Injectable()
export class SupabaseJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;

    if (!authHeader) throw new UnauthorizedException('No token');

    const [type, token] = authHeader.split(' ');

    if (type !== 'Bearer' || !token)
      throw new UnauthorizedException('Invalid token');

    try {
      const publicKey = process.env.SUPABASE_JWT_KEY!;
      const decoded = jwt.verify(token, publicKey, {
        algorithms: ['HS256'],
      });
      // Token Supabase to zawsze obiekt z `sub`; sam string (payload nie-JSON) odrzucamy
      if (typeof decoded === 'string' || !decoded.sub) {
        throw new UnauthorizedException('Invalid token');
      }

      request.user = decoded;

      return true;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
