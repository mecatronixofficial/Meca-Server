import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { AppUrls } from '../common/app-urls';
import { verifyPassword } from '../common/passwords';
import { MailService } from '../mail/mail.service';
import { AdminsService } from './admins.service';
import { Admin, AdminRole } from './entities/admin.entity';

describe('admin credential notifications', () => {
  function fixture() {
    const admin = { id: 'fixture-id', name: 'Fixture', email: 'fixture@example.com', phone: '9876543210', role: AdminRole.ADMIN };
    const repository = { findOneBy: jest.fn(({ id }: { id?: string }) => Promise.resolve(id ? { ...admin } : null)), create: jest.fn(value => value), save: jest.fn(value => Promise.resolve({ ...admin, ...value })) };
    const mail = { trySend: jest.fn<Promise<boolean>, [unknown]>(() => Promise.resolve(true)) };
    const service = new AdminsService(repository as unknown as Repository<Admin>, mail as unknown as MailService, new ConfigService({ BCRYPT_SALT_ROUNDS: 4 }), { admin: 'https://admin.example', adminLogin: 'https://admin.example/' } as AppUrls);
    return { admin, repository, mail, service };
  }
  it('hashes a created password and sends recovery instructions without credentials', async () => {
    const test = fixture(); const password = ' Private-Passw0rd! ';
    await test.service.create({ name: test.admin.name, email: test.admin.email, phone: test.admin.phone, password });
    const stored = test.repository.save.mock.calls[0][0].password as string;
    expect(stored).not.toBe(password); expect(await verifyPassword(password, stored)).toBe(true);
    const notification = test.mail.trySend.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(notification.data).not.toHaveProperty('password');
    expect(JSON.stringify(notification)).not.toContain(password);
    expect(notification.data.resetUrl).toBe('https://admin.example/forgot-password');
  });
  it('does not include a replacement password in the update notification', async () => {
    const test = fixture(); const password = 'Replacement-Passw0rd!';
    await test.service.update(test.admin.id, { password }, { id: test.admin.id, email: test.admin.email, role: AdminRole.ADMIN });
    const notification = test.mail.trySend.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(notification.data).not.toHaveProperty('password'); expect(JSON.stringify(notification)).not.toContain(password);
  });
});
