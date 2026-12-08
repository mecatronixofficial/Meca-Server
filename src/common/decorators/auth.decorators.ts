import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { AdminRole } from '../../admins/entities/admin.entity';
import type { AdminPage } from '../admin-pages';
import type { AuthRequest, AuthUser } from '../guards/jwt-auth.guard';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Skips the global JWT guard for a route or controller. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Restricts a route or controller to the listed admin roles. */
export const Roles = (...roles: AdminRole[]) => SetMetadata(ROLES_KEY, roles);

export const PAGES_KEY = 'adminPages';

export interface PageAccess {
  /** Pages that may use the route. */
  pages: AdminPage[];
  /** Extra pages that may only read (GET), e.g. the Projects page loading the client list. */
  read?: AdminPage[];
}

/** Limits a route or controller to admins with access to one of these admin panel pages. */
export const Pages = (pages: AdminPage[], options: { read?: AdminPage[] } = {}) => SetMetadata(PAGES_KEY, { pages, read: options.read } satisfies PageAccess);

/** Injects the authenticated admin's JWT payload. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => context.switchToHttp().getRequest<AuthRequest>().user,
);
