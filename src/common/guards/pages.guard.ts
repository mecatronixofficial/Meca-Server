import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminRole } from '../../admins/entities/admin.entity';
import { IS_PUBLIC_KEY, PAGES_KEY, type PageAccess } from '../decorators/auth.decorators';
import { AuthRequest } from './jwt-auth.guard';

/**
 * Global guard: enforces @Pages(...). Runs after JwtAuthGuard. Public routes, superadmins and
 * admins without a page list (full access) pass; others need one of the route's pages.
 */
@Injectable()
export class PagesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    const access = this.reflector.getAllAndOverride<PageAccess | undefined>(PAGES_KEY, targets);
    if (!access || this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const { user } = request;
    if (!user) return true; // JwtAuthGuard has already rejected unauthenticated requests.
    if (user.role === AdminRole.SUPERADMIN || user.permissions == null) return true;

    const allowed = request.method === 'GET' ? [...access.pages, ...(access.read ?? [])] : access.pages;
    if (allowed.some((page) => user.permissions!.includes(page))) return true;
    throw new ForbiddenException("You don't have access to this page. Ask a superadmin to give you access.");
  }
}
