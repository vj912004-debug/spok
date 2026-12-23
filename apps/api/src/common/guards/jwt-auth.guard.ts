import { ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { AuthUser } from '../decorators/current-user.decorator.js';

/** Customer and vendor portal logins may only use authentication and their own portal API. */
export function portalPathAllowed(path: string) {
  const clean = path.split('?')[0];
  return (
    clean === '/api/auth/me' ||
    clean === '/api/auth/logout' ||
    clean === '/api/auth/login' ||
    clean.startsWith('/api/portal/') ||
    clean === '/api/portal'
  );
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const allowed = (await super.canActivate(context)) as boolean;
    if (!allowed) return false;
    const req = context.switchToHttp().getRequest<{ user?: AuthUser; originalUrl?: string; url?: string }>();
    const user = req.user;
    if (user && (user.customerId || user.vendorId) && !portalPathAllowed(req.originalUrl || req.url || '')) {
      throw new ForbiddenException('Portal accounts can only open their own portal.');
    }
    return true;
  }
}
