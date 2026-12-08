import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminRole } from '../../admins/entities/admin.entity';
import type { AdminPage } from '../admin-pages';
import { IS_PUBLIC_KEY, PAGES_KEY, type PageAccess } from '../decorators/auth.decorators';
import { PagesGuard } from './pages.guard';

const context = (meta: { access?: PageAccess; isPublic?: boolean }, method: string, user?: { role: AdminRole; permissions?: AdminPage[] | null }) => {
  const handler = () => undefined;
  if (meta.access) Reflect.defineMetadata(PAGES_KEY, meta.access, handler);
  if (meta.isPublic) Reflect.defineMetadata(IS_PUBLIC_KEY, true, handler);
  return {
    getHandler: () => handler,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ method, user: user && { id: '1', email: 'a@b.c', ...user } }) }),
  } as unknown as ExecutionContext;
};

describe('PagesGuard', () => {
  const guard = new PagesGuard(new Reflector());
  const clients: PageAccess = { pages: ['clients'], read: ['projects'] };
  const admin = (permissions: AdminPage[] | null) => ({ role: AdminRole.ADMIN, permissions });

  it('allows routes without page metadata', () => {
    expect(guard.canActivate(context({}, 'POST', admin([])))).toBe(true);
  });

  it('allows superadmins and admins with full access (null)', () => {
    expect(guard.canActivate(context({ access: clients }, 'DELETE', { role: AdminRole.SUPERADMIN, permissions: [] }))).toBe(true);
    expect(guard.canActivate(context({ access: clients }, 'DELETE', admin(null)))).toBe(true);
  });

  it('allows an admin with the page', () => {
    expect(guard.canActivate(context({ access: clients }, 'POST', admin(['clients'])))).toBe(true);
  });

  it('lets read-only pages GET but not write', () => {
    expect(guard.canActivate(context({ access: clients }, 'GET', admin(['projects'])))).toBe(true);
    expect(() => guard.canActivate(context({ access: clients }, 'POST', admin(['projects'])))).toThrow(ForbiddenException);
  });

  it('rejects an admin without the page', () => {
    expect(() => guard.canActivate(context({ access: clients }, 'GET', admin(['blogs'])))).toThrow(ForbiddenException);
  });

  it('skips public routes', () => {
    expect(guard.canActivate(context({ access: clients, isPublic: true }, 'GET', admin([])))).toBe(true);
  });
});
