import { MigrationInterface, QueryRunner } from 'typeorm';

/** Job applications sent from the website's Careers page. */
export class JobApplications1795910000000 implements MigrationInterface {
  name = 'JobApplications1795910000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `CREATE TABLE IF NOT EXISTS job_applications(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now(),
        job_opening_id uuid REFERENCES job_openings(id) ON DELETE SET NULL,
        role_title varchar(100) NOT NULL,
        name varchar(100) NOT NULL,
        email varchar(200) NOT NULL,
        phone varchar(30) NOT NULL,
        city varchar(100) NOT NULL DEFAULT '',
        experience varchar(40) NOT NULL DEFAULT '',
        notice_period varchar(40) NOT NULL DEFAULT '',
        portfolio_url varchar(300) NOT NULL DEFAULT '',
        resume_url varchar,
        cover_letter varchar(3000) NOT NULL DEFAULT '',
        status varchar(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'shortlisted', 'rejected', 'hired')),
        notes varchar(2000) NOT NULL DEFAULT ''
      )`,
    );
    await q.query(`CREATE INDEX IF NOT EXISTS job_applications_created_idx ON job_applications("createdAt")`);
    await q.query(`CREATE INDEX IF NOT EXISTS job_applications_opening_idx ON job_applications(job_opening_id)`);
    await q.query(`CREATE INDEX IF NOT EXISTS job_applications_email_idx ON job_applications(email)`);
    await q.query(`CREATE INDEX IF NOT EXISTS job_applications_status_idx ON job_applications(status)`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS job_applications`);
  }
}
