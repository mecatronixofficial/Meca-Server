import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Invoices, quotations and vouchers were removed from the admin panel and the API.
 * Takes those pages out of admins' saved page access, so their access can still be saved.
 * The invoices and vouchers tables are left as they were: their data is kept, just no longer used.
 */
export class RemoveBilling1796300000000 implements MigrationInterface {
  name = 'RemoveBilling1796300000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `UPDATE admins SET permissions = (
         SELECT COALESCE(jsonb_agg(page), '[]'::jsonb)
         FROM jsonb_array_elements_text(permissions) AS page
         WHERE page NOT IN ('invoices', 'quotations', 'vouchers')
       )
       WHERE permissions IS NOT NULL AND permissions ?| array['invoices', 'quotations', 'vouchers']`,
    );
  }

  /** The removed pages can't be restored to the admins who had them. */
  async down(): Promise<void> {}
}
