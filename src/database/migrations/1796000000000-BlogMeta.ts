import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Blog category, related service and "featured" flag for the website's /blogs page.
 * Additive: existing blogs get an empty category (shown as "From the team") and are not featured.
 * The launch articles (src/database/seeds/blogs.seed.ts) get their category and service filled in.
 */
export class BlogMeta1796000000000 implements MigrationInterface {
  name = 'BlogMeta1796000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE blogs ADD COLUMN IF NOT EXISTS category varchar(60) NOT NULL DEFAULT ''`);
    await q.query(`ALTER TABLE blogs ADD COLUMN IF NOT EXISTS service varchar(60) NOT NULL DEFAULT ''`);
    await q.query(`ALTER TABLE blogs ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false`);

    for (const [name, category, service] of LAUNCH_ARTICLES) {
      await q.query(`UPDATE blogs SET category = $2, service = $3 WHERE blog_name = $1 AND category = ''`, [name, category, service]);
    }
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE blogs DROP COLUMN IF EXISTS is_featured`);
    await q.query(`ALTER TABLE blogs DROP COLUMN IF EXISTS service`);
    await q.query(`ALTER TABLE blogs DROP COLUMN IF EXISTS category`);
  }
}

/** [title, category, related service slug]; kept here so the migration never depends on seed code. */
const LAUNCH_ARTICLES: [string, string, string][] = [
  ['How custom ERP software improves business operations', 'ERP & Operations', 'erp-development'],
  ['Why Next.js is a strong choice for modern business websites', 'Web Development', 'web-development'],
  ['How to choose the right technology stack for a business application', 'Engineering', 'custom-software'],
  ['How we run a software project at Mecatronix: from discovery to launch', 'Inside Mecatronix', 'custom-software'],
  ['Software for textile businesses: from yarn lots to export dispatch', 'Industries', 'erp-development'],
  ['Practical AI and automation for small and mid-sized businesses', 'AI & Automation', 'ai-automation'],
];
