import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { ExecutionContext, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource, Repository } from 'typeorm';
import { Admin, AdminRole } from '../admins/entities/admin.entity';
import { JwtAuthGuard, AuthRequest } from '../common/guards/jwt-auth.guard';
import { credentialVersion } from '../common/passwords';
import { AuthService } from './auth.service';
import { PasswordReset } from './entities/password-reset.entity';

const secret = 'isolated-auth-test-secret-longer-than-32-characters';
const config = new ConfigService({ JWT_SECRET: secret });
const jwt = new JwtService({ secret });
const reflector = new Reflector();
const original = { id: 'c057e474-9485-4704-8c27-a6c21f437765', email: 'isolated@example.com', role: AdminRole.ADMIN, password: 'stored-password-hash' };

function setup(account: typeof original | null = { ...original }) {
  const request = { headers: {}, cookies: {} } as unknown as AuthRequest;
  const repository = { findOne: jest.fn(() => Promise.resolve(account)) };
  const guard = new JwtAuthGuard(jwt, reflector, { getRepository: () => repository } as unknown as DataSource, config);
  const context = { getHandler: () => function handler() {}, getClass: () => class Controller {}, switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
  const authorize = async (hash = original.password, extra = {}) => {
    request.headers.authorization = 'Bearer ' + await jwt.signAsync({ id: original.id, email: original.email, role: original.role, credentialVersion: credentialVersion(hash, secret), ...extra });
  };
  return { guard, context, request, repository, authorize, account };
}

describe('credential-bound admin sessions', () => {
  it('accepts a current signed token without exposing password material to handlers', async () => {
    const test = setup(); await test.authorize();
    await expect(test.guard.canActivate(test.context)).resolves.toBe(true);
    expect(test.request.user).toEqual({ id: original.id, email: original.email, role: original.role });
    expect(test.request.user).not.toHaveProperty('password');
    expect(test.request.user).not.toHaveProperty('credentialVersion');
  });
  it('revokes an existing token after the stored password changes', async () => {
    const test = setup(); await test.authorize();
    test.account!.password = 'new-password-hash';
    await expect(test.guard.canActivate(test.context)).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('rejects tokens from before credential binding was deployed', async () => {
    const test = setup(); await test.authorize(original.password, { credentialVersion: undefined });
    await expect(test.guard.canActivate(test.context)).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('rejects a deleted account', async () => {
    const test = setup(null); await test.authorize();
    await expect(test.guard.canActivate(test.context)).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('rejects a forged bearer token', async () => {
    const test = setup(); test.request.headers.authorization = 'Bearer forged';
    await expect(test.guard.canActivate(test.context)).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('re-reads role changes instead of trusting a stale token role', async () => {
    const test = setup(); await test.authorize(); test.account!.role = AdminRole.SUPERADMIN;
    await expect(test.guard.canActivate(test.context)).resolves.toBe(true);
    expect(test.request.user.role).toBe(AdminRole.SUPERADMIN);
  });
  it('uses a keyed credential fingerprint', () => {
    expect(credentialVersion(original.password, secret)).not.toBe(original.password);
    expect(credentialVersion(original.password, secret)).not.toBe(credentialVersion(original.password, 'different-secret'));
  });
});

describe('consumed password reset tokens', () => {
  it('rejects an already consumed token before updating a password or notifying anyone', async () => {
    const update = jest.fn(); const mail = { trySend: jest.fn() };
    const query = { delete: () => query, where: () => query, returning: () => query, execute: () => Promise.resolve({ raw: [] }) };
    const resets = { manager: { transaction: async (run: (manager: unknown) => Promise<unknown>) => run({ getRepository: (entity: unknown) => entity === PasswordReset ? { createQueryBuilder: () => query } : { update } }) } };
    const service = new AuthService({} as Repository<Admin>, resets as unknown as Repository<PasswordReset>, jwt, mail as never, config, {} as never);
    await expect(service.resetPassword('consumed-token', 'New-Passw0rd!')).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled(); expect(mail.trySend).not.toHaveBeenCalled();
  });
});
