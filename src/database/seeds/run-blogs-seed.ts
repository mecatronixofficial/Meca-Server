import dataSource from '../data-source';
import { Blog } from '../../blogs/entities/blog.entity';
import { seedBlogs } from './blogs.seed';

/**
 * CLI entry point: `npm run seed:blogs` (dev) or `npm run seed:blogs:prod` (built).
 * Adds the launch articles to /blogs; ones already present (same title) are left untouched.
 * SITE_URL sets where the cover images are served from (default https://www.mecatronix.one).
 */
async function main() {
  const siteUrl = process.env.SITE_URL?.trim() || 'https://www.mecatronix.one';
  await dataSource.initialize();
  try {
    const { created, skipped } = await seedBlogs(dataSource.getRepository(Blog), siteUrl);
    for (const name of created) console.log(`Added: ${name}`);
    for (const name of skipped) console.log(`Already present, skipped: ${name}`);
    console.log(`${created.length} blog(s) added, ${skipped.length} skipped.`);
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: Error) => {
  console.error(`Blog seed failed: ${error.message}`);
  process.exit(1);
});
