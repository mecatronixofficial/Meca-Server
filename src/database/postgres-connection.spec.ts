import { postgresSsl, postgresUrl } from './postgres-connection';
describe('verified PostgreSQL TLS', () => {
  it('uses the system trust store without disabling certificate verification', () => expect(postgresSsl({DB_SSL:'true'})).toEqual({rejectUnauthorized:true}));
  it('keeps explicit non-TLS development connections available', () => expect(postgresSsl({DB_SSL:'false'})).toBe(false));
  it('rejects a missing custom certificate path', () => expect(() => postgresSsl({DB_SSL:'true',DB_SSL_CA:'missing-audit-certificate.pem'})).toThrow('DB_SSL_CA'));
  it('keeps custom CA verification enabled', () => expect(postgresSsl({DB_SSL:'true',DB_SSL_CA:'-----BEGIN CERTIFICATE-----\nexample\n-----END CERTIFICATE-----'})).toMatchObject({rejectUnauthorized:true}));
  it('does not let connection-string sslmode disable explicit verification', () => expect(postgresUrl('postgresql://test:test@localhost/db?sslmode=no-verify')).not.toContain('sslmode'));
});
