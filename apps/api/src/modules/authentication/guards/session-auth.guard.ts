import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthUser } from '@idesk/shared';
import type { Request } from 'express';
import { SessionsService } from '../../sessions/sessions.service';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionsService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();

    const cookieName = this.config.get<string>('COOKIE_NAME', 'idesk_sid');
    const rawToken = req.cookies?.[cookieName] as string | undefined;

    if (!rawToken) {
      throw new UnauthorizedException('Authentication required');
    }

    const user = await this.sessions.validateSession(rawToken);
    if (!user) {
      throw new UnauthorizedException('Session is invalid, expired, or revoked');
    }

    if (!SAFE_METHODS.has(req.method.toUpperCase())) {
      const csrfHeader = req.headers['x-csrf-token'];
      if (
        typeof csrfHeader !== 'string' ||
        csrfHeader.length === 0 ||
        csrfHeader !== user.csrfToken
      ) {
        throw new ForbiddenException('Invalid or missing CSRF token');
      }
    }

    req.user = user;
    return true;
  }
}
