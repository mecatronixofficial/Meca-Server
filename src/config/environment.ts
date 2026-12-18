const REQUIRED = ['DATABASE_URL', 'JWT_SECRET', 'R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL'] as const;
const URLS = [
  'DATABASE_URL',
  'R2_PUBLIC_URL',
  'LOCAL_URL',
  'CLIENT_URL',
  'ADMIN_URL',
  'API_URL',
  'RESET_PASSWORD_URL',
  'SITE_REVALIDATE_URL',
] as const;
/** Reads an env value as text; non-scalar values count as empty. */
const text = (value: unknown): string => (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : '');

const isValidUrl = (value: string): boolean => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

/**
 * Cleans up common mistakes in hosting dashboards (e.g. Vercel): surrounding quotes,
 * stray whitespace, and web URLs entered without a scheme ("api.example.com").
 */
function normalizeUrl(key: string, raw: string): string {
  let value = raw.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  if (value && key !== 'DATABASE_URL' && !/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    value = `${/^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(value) ? 'http' : 'https'}://${value}`;
  }
  return value;
}

const INTEGER_DEFAULTS: Record<string, number> = {
  PORT: 5000,
  COOKIE_MAX_AGE_MS: 3_600_000,
  DATABASE_CONNECTION_LIMIT: 10,
  BCRYPT_SALT_ROUNDS: 12,
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024,
  MAX_UPLOAD_FILES: 10,
  RATE_LIMIT_WINDOW_MS: 900_000,
  RATE_LIMIT_MAX_REQUESTS: 150,
};

export function validateEnvironment(input: Record<string, unknown>): Record<string, unknown> {
  const env = { ...input };

  const missing = REQUIRED.filter((key) => !text(env[key]).trim());
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  if (text(env.JWT_SECRET).length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');

  for (const key of URLS) {
    const value = normalizeUrl(key, text(env[key]));
    if (!value) continue;
    if (isValidUrl(value)) {
      env[key] = value;
      continue;
    }
    const hint = `${key} must be a valid URL such as https://example.com (check the value in your hosting environment settings)`;
    if ((REQUIRED as readonly string[]).includes(key)) throw new Error(hint);
    // An optional URL should not take the whole API down: warn and treat it as unset.
    console.warn(`[environment] Ignoring ${key}: ${hint}`);
    env[key] = '';
  }

  for (const [key, fallback] of Object.entries(INTEGER_DEFAULTS)) {
    const raw = env[key];
    const value = raw === undefined || raw === '' ? fallback : Number(raw);
    if (!Number.isInteger(value) || value <= 0) throw new Error(`${key} must be a positive integer`);
    env[key] = value;
  }

  if (env.NODE_ENV === 'production' && env.DB_SYNCHRONIZE === 'true') {
    throw new Error('DB_SYNCHRONIZE cannot be enabled in production');
  }
  return env;
}
