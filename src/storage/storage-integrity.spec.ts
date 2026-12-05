import { S3Client } from '@aws-sdk/client-s3';
import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';

describe('storage deletion result integrity', () => {
  const config = new ConfigService({ R2_BUCKET: 'isolated-fixture', R2_PUBLIC_URL: 'https://storage.example', R2_ACCOUNT_ID: 'fixture', R2_ACCESS_KEY_ID: 'fixture', R2_SECRET_ACCESS_KEY: 'fixture' });
  afterEach(() => jest.restoreAllMocks());
  it('reports partial deletion failures instead of claiming that all files were deleted', async () => {
    jest.spyOn(S3Client.prototype, 'send').mockImplementation(() => Promise.resolve({ Errors: [{ Key: 'works/one.png', Code: 'AccessDenied' }] }) as never);
    await expect(new StorageService(config).remove(['https://storage.example/works/one.png'])).rejects.toBeInstanceOf(BadGatewayException);
  });
  it('returns confirmed keys after a successful deletion', async () => {
    jest.spyOn(S3Client.prototype, 'send').mockImplementation(() => Promise.resolve({}) as never);
    await expect(new StorageService(config).remove(['https://storage.example/works/one.png'])).resolves.toEqual(['works/one.png']);
  });
  it('rejects foreign storage URLs before making a storage request', async () => {
    const send = jest.spyOn(S3Client.prototype, 'send');
    await expect(new StorageService(config).remove(['https://foreign.example/one.png'])).rejects.toBeInstanceOf(BadRequestException);
    expect(send).not.toHaveBeenCalled();
  });
});
