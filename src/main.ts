import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { IncomingMessage, ServerResponse } from 'http';
import { AppModule } from './app.module';
import { configureApp, docsEnabled, DOCS_PATH } from './app.setup';

const createApp = async () => configureApp(await NestFactory.create<NestExpressApplication>(AppModule));

async function bootstrap(): Promise<void> {
  const app = await createApp();
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT') ?? 5000;
  await app.listen(port, config.get<string>('HOST') ?? '0.0.0.0');

  const logger = new Logger('Bootstrap');
  logger.log(`Mecatronix API listening on port ${port} (${config.get<string>('NODE_ENV') ?? 'development'})`);
  if (docsEnabled(config)) logger.log(`API docs: http://localhost:${port}/${DOCS_PATH}`);
}

/**
 * Vercel: one Nest app per warm instance, reused across requests, so each instance holds a
 * single small DB pool. A failed init is dropped so the next request can retry.
 */
let serverless: Promise<(req: IncomingMessage, res: ServerResponse) => void> | undefined;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  serverless ??= createApp()
    .then(async (app) => {
      await app.init();
      return app.getHttpAdapter().getInstance() as (req: IncomingMessage, res: ServerResponse) => void;
    })
    .catch((err: unknown) => {
      serverless = undefined;
      throw err;
    });
  (await serverless)(req, res);
}

if (!process.env.VERCEL) void bootstrap();
