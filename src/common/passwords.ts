import bcrypt from 'bcrypt';
import { createHmac } from 'crypto';

/** A signed token contains only a keyed fingerprint; changing the stored password revokes it. */
export const credentialVersion = (hash: string, secret: string) => createHmac('sha256', secret).update('admin-credentials:' + hash).digest('base64url');

export const PASSWORD_MIN_LENGTH = 8;
export const DEFAULT_SALT_ROUNDS = 12;

export const hashPassword = (plain: string, rounds = DEFAULT_SALT_ROUNDS) => bcrypt.hash(plain, rounds);

export const verifyPassword = async (plain: string, hash?: string | null) => (plain && hash ? bcrypt.compare(plain, hash) : false);
