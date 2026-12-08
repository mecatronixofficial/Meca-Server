import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { Admin, AdminRole } from '../admins/entities/admin.entity';
import { credentialVersion } from '../common/passwords';
import { ENTITIES } from '../database/entities';
import { MailService } from '../mail/mail.service';
import { StorageService } from '../storage/storage.service';
import { JobApplication } from './entities/job-application.entity';
import { JobOpening } from './entities/job-opening.entity';

describe('job application routes', () => {
  let app: NestExpressApplication;
  let base: string;
  let token: string;
  let saved: JobApplication[];
  let fetchSpy: jest.SpyInstance;
  const admin = { id: randomUUID(), email: 'staff@example.com', role: AdminRole.ADMIN, password: 'applications-test-password-hash' };
  const openId = randomUUID(), closedId = randomUUID();
  const openings = [
    { id: openId, title: 'Full Stack Developer', is_active: true },
    { id: closedId, title: 'Closed role', is_active: false },
  ];
  const originalFetch = global.fetch;
  const mail = { trySend: jest.fn(() => Promise.resolve(true)) };
  const storage = {
    upload: jest.fn(() => Promise.resolve([{ url: 'https://media.example.com/resumes/2026/12/cv.pdf' }])),
    removeQuietly: jest.fn(() => Promise.resolve()),
  };
  const applications = {
    create: (dto: Partial<JobApplication>) => dto,
    save: jest.fn((row: JobApplication) => {
      const next = { ...row, id: row.id ?? randomUUID(), createdAt: row.createdAt ?? new Date(), updatedAt: new Date() };
      saved = [...saved.filter((item) => item.id !== next.id), next];
      return Promise.resolve(next);
    }),
    findOneBy: jest.fn(({ id }: { id: string }) => Promise.resolve(saved.find((row) => row.id === id) ?? null)),
    remove: jest.fn((row: JobApplication) => { saved = saved.filter((item) => item.id !== row.id); return Promise.resolve(row); }),
    countBy: jest.fn(() => Promise.resolve(saved.filter((row) => row.status === 'new').length)),
    createQueryBuilder: () => {
      const query = {
        orderBy: () => query, andWhere: () => query,
        getMany: () => Promise.resolve(saved),
        skip: () => query, take: () => query,
        getManyAndCount: () => Promise.resolve([saved, saved.length]),
      };
      return query;
    },
  };
  const openingRepo = { findOneBy: jest.fn(({ id }: { id: string }) => Promise.resolve(openings.find((o) => o.id === id) ?? null)) };

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test', DATABASE_URL: 'postgresql://test:test@localhost:5432/applications_test',
      JWT_SECRET: 'applications-test-secret-at-least-thirty-two-chars',
      R2_ACCOUNT_ID: 'test', R2_ACCESS_KEY_ID: 'test', R2_SECRET_ACCESS_KEY: 'test',
      R2_BUCKET: 'test', R2_PUBLIC_URL: 'https://media.example.com',
      DB_SSL: 'false', DB_SYNCHRONIZE: 'false', SWAGGER_ENABLED: 'false', ADMIN_EMAIL: 'team@example.com',
      SITE_REVALIDATE_URL: 'http://applications-webhook.test/api/revalidate', SITE_REVALIDATE_SECRET: 'applications-test-refresh-secret',
    });
    fetchSpy = jest.spyOn(global, 'fetch').mockImplementation((...args) => {
      if (args[0] === process.env.SITE_REVALIDATE_URL) return Promise.resolve(Response.json({ ok: true }));
      return originalFetch(...args);
    });
    const { AppModule } = await import('../app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DataSource).useValue({
        options: { type: 'postgres' }, entityMetadatas: [], manager: {}, isInitialized: false,
        getRepository: (entity: unknown) =>
          entity === JobApplication ? applications : entity === JobOpening ? openingRepo : entity === Admin ? { findOne: () => Promise.resolve(admin) } : {},
      })
      .overrideProvider(MailService).useValue(mail)
      .overrideProvider(StorageService).useValue(storage)
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.setGlobalPrefix('mec-api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
    token = await app.get(JwtService).signAsync({ id: admin.id, email: admin.email, role: admin.role, credentialVersion: credentialVersion(admin.password, process.env.JWT_SECRET!) });
  });
  afterAll(async () => { await app?.close(); fetchSpy?.mockRestore(); });
  beforeEach(() => { saved = []; jest.clearAllMocks(); });

  const form = (fields: Record<string, string>, resume?: Blob) => {
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.append(key, value);
    if (resume) body.append('resume', resume, 'cv.pdf');
    return body;
  };
  const valid = { name: 'Divya Shankar', email: ' Divya@Example.com ', phone: '+91 98765 43210', cover_letter: 'I build Next.js apps.' };
  const pdf = () => new Blob([new TextEncoder().encode('%PDF-1.7 test')], { type: 'application/pdf' });
  // As the website sends it: its site key skips the per-IP limit (it limits each visitor itself)
  const apply = (body: FormData) => fetch(base + '/mec-api/job-application/apply', { method: 'POST', body, headers: { 'x-site-key': process.env.SITE_REVALIDATE_SECRET! } });
  const headers = () => ({ Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' });

  it('registers the application entity', () => {
    expect(ENTITIES).toContain(JobApplication);
  });

  it('saves an application for an open role with its CV, emails both sides, and leaves the website cache alone', async () => {
    const response = await apply(form({ ...valid, job_opening_id: openId }, pdf()));
    expect(response.status).toBe(201);
    const json = await response.json() as { data: { id: string; role_title: string } };
    expect(json.data).toEqual({ id: expect.any(String), role_title: 'Full Stack Developer' });
    expect(saved[0]).toMatchObject({ email: 'divya@example.com', role_title: 'Full Stack Developer', status: 'new', resume_url: 'https://media.example.com/resumes/2026/12/cv.pdf' });
    expect(storage.upload).toHaveBeenCalledWith(expect.any(Array), 'resumes');
    expect(mail.trySend).toHaveBeenCalledTimes(2);
    expect(fetchSpy).not.toHaveBeenCalledWith(process.env.SITE_REVALIDATE_URL, expect.anything());
  });

  it('accepts a general application without a role or CV', async () => {
    const response = await apply(form(valid));
    expect(response.status).toBe(201);
    expect(saved[0]).toMatchObject({ job_opening_id: null, role_title: 'General application', resume_url: null });
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it('rejects a closed role, a CV that is not a PDF, and missing fields', async () => {
    expect((await apply(form({ ...valid, job_opening_id: closedId }))).status).toBe(400);
    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], { type: 'image/png' });
    expect((await apply(form(valid, png))).status).toBe(400);
    expect((await apply(form({ ...valid, phone: 'call me' }))).status).toBe(400);
    expect((await apply(form({ ...valid, portfolio_url: 'javascript:alert(1)' }))).status).toBe(400);
    expect(saved).toEqual([]);
  });

  it('limits direct submissions per IP', async () => {
    const direct = () => fetch(base + '/mec-api/job-application/apply', { method: 'POST', body: form({ ...valid, phone: 'x' }), headers: { 'x-forwarded-for': '203.0.113.9' } });
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await direct()).status);
    expect(statuses.at(-1)).toBe(429);
  });

  it('keeps applications behind the admin login', async () => {
    expect((await fetch(base + '/mec-api/job-application/getall')).status).toBe(401);
    expect((await fetch(base + '/mec-api/job-application/edit/' + randomUUID(), { method: 'PUT', body: '{}' })).status).toBe(401);
  });

  it('lets the team move an application along and delete it with its CV', async () => {
    await apply(form(valid, pdf()));
    const id = saved[0].id;
    const list = await fetch(base + '/mec-api/job-application/getall', { headers: headers() });
    expect((await list.json() as { data: JobApplication[] }).data).toHaveLength(1);

    const edit = await fetch(base + '/mec-api/job-application/edit/' + id, { method: 'PUT', headers: headers(), body: JSON.stringify({ status: 'shortlisted', notes: 'Strong portfolio' }) });
    expect(edit.status).toBe(200);
    expect(saved[0]).toMatchObject({ status: 'shortlisted', notes: 'Strong portfolio' });
    expect((await fetch(base + '/mec-api/job-application/edit/' + id, { method: 'PUT', headers: headers(), body: JSON.stringify({ status: 'maybe' }) })).status).toBe(400);

    expect((await fetch(base + '/mec-api/job-application/delete/' + id, { method: 'DELETE', headers: headers() })).status).toBe(200);
    expect(saved).toEqual([]);
    expect(storage.removeQuietly).toHaveBeenCalledWith(['https://media.example.com/resumes/2026/12/cv.pdf']);
  });
});
