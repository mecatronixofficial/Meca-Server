import { ConfigService } from '@nestjs/config';
import { credentialVersion } from '../passwords';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { DataSource } from 'typeorm';
import { Admin, AdminRole } from '../../admins/entities/admin.entity';
import type { AdminPage } from '../admin-pages';
import { IS_PUBLIC_KEY } from '../decorators/auth.decorators';

export const AUTH_COOKIE = 'admin_token';

export interface AuthUser {
  id: string;
  email: string;
  role: AdminRole;
  /** Pages this admin may use; null means all. Set from the database on each request, never from the token. */
  permissions?: AdminPage[] | null;
  credentialVersion?: string;
}

export interface AuthRequest extends Request {
  user: AuthUser;
}

/**
 * Global guard: every route requires a valid JWT (cookie or Bearer header) unless marked @Public().
 * The account is re-read on each request, so deleting an admin or changing a role takes effect
 * immediately instead of when the token expires.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly db: DataSource,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    const request = context.switchToHttp().getRequest<AuthRequest>();

    // Public routes stay open, but still recognise a signed-in admin so a handler can show
    // them more (e.g. unverified reviews) than an anonymous visitor. Bad tokens are ignored here.
    if (isPublic) {
      await this.authenticate(request).catch(() => undefined);
      return true;
    }

    await this.authenticate(request);
    return true;
  }

  private async authenticate(request: AuthRequest) {
    const header = request.headers.authorization;
    const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    const token = (request.cookies?.[AUTH_COOKIE] as string | undefined) ?? bearer;
    if (!token) throw new UnauthorizedException('Access denied. Token required.');

    let payload: AuthUser;
    try {
      payload = await this.jwt.verifyAsync<AuthUser>(token);
    } catch (error) {
      const expired = (error as Error)?.name === 'TokenExpiredError';
      throw new UnauthorizedException(expired ? 'Session expired. Please log in again.' : 'Invalid authentication token.');
    }

    const admin = await this.db.getRepository(Admin).findOne({ where: { id: payload.id }, select: { id: true, email: true, role: true, password: true, permissions: true } });
    if (!admin) throw new UnauthorizedException('Account no longer exists. Please log in again.');
    if (payload.credentialVersion !== credentialVersion(admin.password, this.config.getOrThrow<string>('JWT_SECRET'))) {
      throw new UnauthorizedException('Your password changed. Please log in again.');
    }
    request.user = { id: admin.id, email: admin.email, role: admin.role, permissions: admin.permissions };
    return true;
  }
}
