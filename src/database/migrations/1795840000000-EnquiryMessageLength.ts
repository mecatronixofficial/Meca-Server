import { MigrationInterface, QueryRunner } from 'typeorm';

/** Additive capacity change for the public form's 4,000-character message and metadata prefix. */
export class EnquiryMessageLength1795840000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE enquiries ALTER COLUMN message TYPE varchar(5000)');
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    const [result] = await queryRunner.query('SELECT COUNT(*)::int AS total FROM enquiries WHERE length(message) > 1000');
    if (result.total > 0) throw new Error('Cannot shorten enquiry messages while longer messages exist. No data was changed.');
    await queryRunner.query('ALTER TABLE enquiries ALTER COLUMN message TYPE varchar(1000)');
  }
}
