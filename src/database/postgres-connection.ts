import { existsSync, readFileSync } from 'fs';

type Env = Record<string, unknown>;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/**
 * TLS settings for PostgreSQL.
 * - DB_SSL=false: plain connection.
 * - DB_SSL=true + DB_SSL_CA: verify the server against that CA (PEM text or a file path). Use this with Aiven's ca.pem.
 * - DB_SSL=true without a CA: verify against the system trust store. Custom/self-signed CAs must be configured explicitly.
 */
export function postgresSsl(env: Env): false | { ca?: string; rejectUnauthorized: boolean } {
  if (text(env.DB_SSL) !== 'true') return false;
  const ca = text(env.DB_SSL_CA).trim();
  if (!ca) return { rejectUnauthorized: true };
  const pem = ca.includes('BEGIN CERTIFICATE') ? ca.replace(/\\n/g, '\n') : existsSync(ca) ? readFileSync(ca, 'utf8') : null;
  if (!pem) throw new Error('DB_SSL_CA must be PEM certificate text or a path to an existing file');
  return { ca: pem, rejectUnauthorized: true };
}

/**
 * node-postgres pool settings. On serverless hosts (Vercel) every concurrent request can start its
 * own instance with its own pool, and frozen instances keep their connections open. Small managed
 * databases (e.g. Aiven's ~20 connections) then run out after a couple of page loads, so each
 * instance (which serves one request at a time) gets a single connection.
 */
export function poolOptions(limit: number | string, serverless: boolean) {
  const max = Math.max(1, Number(limit) || 10);
  return serverless
    ? { max: 1, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 5_000, allowExitOnIdle: true }
    : { max, connectionTimeoutMillis: 5_000, idleTimeoutMillis: 30_000 };
}

/** Removes `sslmode`/`ssl*` URL params, which would otherwise override the explicit TLS settings above. */
export function postgresUrl(url: string): string {
  const parsed = new URL(url);
  for (const key of [...parsed.searchParams.keys()]) if (key.startsWith('ssl')) parsed.searchParams.delete(key);
  return parsed.toString();
}
