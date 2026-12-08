import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Page access for admins. Additive: existing admins get NULL, which means every page, so nobody loses access.
 */
export class AdminPermissions1796100000000 implements MigrationInterface {
  name = 'AdminPermissions1796100000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE admins ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT NULL`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE admins DROP COLUMN IF EXISTS permissions`);
  }
}
