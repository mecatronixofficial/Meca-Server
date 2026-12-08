import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * "Our works": a project holds everything the website shows for a client work.
 *
 * 1. Adds website fields to projects (slug, industry, services, overview, challenge, solution,
 *    results, scope, stack, case-study sections, position); a client becomes optional.
 * 2. Copies each project's linked, published case study (works.info) into its sections.
 * 3. Turns stand-alone case studies (works with no project) into projects, linked back to the work.
 * 4. Imports the five works that were written into the website's code (Meca-UI src/data/projects.ts),
 *    or fills the empty fields of a project that already has the same web address.
 * 5. Orders everything as the website showed it, and gives admins who had "Works" or
 *    "Work details & media" access the "Our works" page instead.
 *
 * Additive: works and project_media are not changed or deleted; media stays keyed by slug,
 * which is the same slug the website already used.
 */
export class OurWorks1796200000000 implements MigrationInterface {
  name = 'OurWorks1796200000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS slug varchar(80)`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS industry varchar(80) NOT NULL DEFAULT ''`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS industry_key varchar(40) NOT NULL DEFAULT ''`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS services jsonb NOT NULL DEFAULT '[]'::jsonb`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS overview text NOT NULL DEFAULT ''`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS challenge text NOT NULL DEFAULT ''`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS solution text NOT NULL DEFAULT ''`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS results jsonb NOT NULL DEFAULT '[]'::jsonb`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS scope jsonb NOT NULL DEFAULT '[]'::jsonb`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS stack jsonb NOT NULL DEFAULT '[]'::jsonb`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS sections jsonb NOT NULL DEFAULT '[]'::jsonb`);
    await q.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS position integer NOT NULL DEFAULT 0`);
    await q.query(`ALTER TABLE projects ALTER COLUMN client_id DROP NOT NULL`);
    await q.query(`ALTER TABLE projects ALTER COLUMN project_image SET DEFAULT ''`);
    await q.query(`ALTER TABLE projects ALTER COLUMN project_url SET DEFAULT ''`);

    const projects: DbProject[] = await q.query(`SELECT id, project_name, work_id, slug, sections FROM projects ORDER BY "createdAt" DESC`);
    const works: DbWork[] = await q.query(`SELECT id, title, info, project_id, is_active FROM works ORDER BY "createdAt" DESC`);
    const used = new Set(projects.map((p) => p.slug).filter(Boolean) as string[]);
    const unique = (name: string) => {
      const base = slugify(name).slice(0, 74);
      let slug = base;
      for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
      used.add(slug);
      return slug;
    };

    // Website order before this change: stand-alone works, then admin projects (newest first), then the built-in works.
    const standaloneOrder: string[] = [];
    const adminOrder: string[] = [];

    // 1-2. Slugs for existing projects, and their published case-study sections.
    const claimed = new Set<string>();
    const bySlug = new Map<string, { id: string; hasSections: boolean }>();
    for (const project of projects) {
      const slug = project.slug || unique(project.project_name);
      const linked = works.filter((w) => w.id === project.work_id || w.project_id === project.id);
      linked.forEach((w) => claimed.add(w.id));
      const sections = sectionsOf(linked.filter((w) => w.is_active));
      const hasSections = (project.sections?.length ?? 0) > 0;
      if (!hasSections && sections.length)
        await q.query(`UPDATE projects SET slug = $2, sections = $3::jsonb WHERE id = $1`, [project.id, slug, JSON.stringify(sections)]);
      else await q.query(`UPDATE projects SET slug = $2 WHERE id = $1`, [project.id, slug]);
      bySlug.set(slug, { id: project.id, hasSections: hasSections || sections.length > 0 });
      adminOrder.push(project.id);
    }

    // 3. Stand-alone case studies become projects (or fill a same-named project without sections).
    for (const work of works) {
      if (claimed.has(work.id) || work.project_id) continue;
      const sections = sectionsOf([work]);
      const existing = bySlug.get(slugify(work.title));
      if (existing) {
        if (work.is_active && !existing.hasSections && sections.length) {
          await q.query(`UPDATE projects SET sections = $2::jsonb WHERE id = $1`, [existing.id, JSON.stringify(sections)]);
          existing.hasSections = true;
        }
        continue;
      }
      const slug = unique(work.title);
      const summary = (sections[0]?.details || work.title).replace(/\s+/g, ' ').trim().slice(0, 250);
      const [row] = await q.query(
        `INSERT INTO projects (project_name, slug, short_description, project_image, project_url, sections, is_active, work_id)
         VALUES ($1, $2, $3, $4, '', $5::jsonb, $6, $7) RETURNING id`,
        [work.title.trim().slice(0, 100), slug, summary, sections.find((s) => s.img)?.img ?? '', JSON.stringify(sections), work.is_active, work.id],
      );
      bySlug.set(slug, { id: row.id, hasSections: sections.length > 0 });
      standaloneOrder.push(row.id);
    }

    // 4. The works that were written into the website's code.
    const builtInOrder: string[] = [];
    for (const work of BUILT_IN) {
      const existing = bySlug.get(work.slug);
      if (existing) {
        await q.query(
          `UPDATE projects SET
             industry = CASE WHEN industry = '' THEN $2 ELSE industry END,
             industry_key = CASE WHEN industry_key = '' THEN $3 ELSE industry_key END,
             services = CASE WHEN services = '[]'::jsonb THEN $4::jsonb ELSE services END,
             overview = CASE WHEN overview = '' THEN $5 ELSE overview END,
             scope = CASE WHEN scope = '[]'::jsonb THEN $6::jsonb ELSE scope END
           WHERE id = $1`,
          [existing.id, work.industry, work.industryKey, JSON.stringify(work.services), work.overview, JSON.stringify(work.scope)],
        );
        // Keep the built-in work's place in the order, wherever the matching project came from.
        for (const list of [adminOrder, standaloneOrder]) {
          const at = list.indexOf(existing.id);
          if (at >= 0) list.splice(at, 1);
        }
        builtInOrder.push(existing.id);
        continue;
      }
      used.add(work.slug);
      const [row] = await q.query(
        `INSERT INTO projects (project_name, slug, short_description, project_image, project_url, industry, industry_key, services, overview, scope, is_active)
         VALUES ($1, $2, $3, '', '', $4, $5, $6::jsonb, $7, $8::jsonb, true) RETURNING id`,
        [
          work.client,
          work.slug,
          work.summary,
          work.industry,
          work.industryKey,
          JSON.stringify(work.services),
          work.overview,
          JSON.stringify(work.scope),
        ],
      );
      builtInOrder.push(row.id);
    }

    // 5. Order as the website showed it, then lock in the slug.
    for (const [index, id] of [...standaloneOrder, ...adminOrder, ...builtInOrder].entries()) {
      await q.query(`UPDATE projects SET position = $2 WHERE id = $1`, [id, index + 1]);
    }
    await q.query(`ALTER TABLE projects ALTER COLUMN slug SET NOT NULL`);
    await q.query(`CREATE UNIQUE INDEX IF NOT EXISTS projects_slug_key ON projects (slug)`);

    await q.query(
      `UPDATE admins SET permissions = (
         SELECT COALESCE(jsonb_agg(DISTINCT CASE WHEN page IN ('work', 'project-media') THEN 'projects' ELSE page END), '[]'::jsonb)
         FROM jsonb_array_elements_text(permissions) AS page
       )
       WHERE permissions IS NOT NULL AND permissions ?| array['work', 'project-media']`,
    );
  }

  /**
   * Removes the new columns. Projects created here have no client, and the old schema needs one,
   * so projects without a client are deleted; their works and media are kept.
   */
  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX IF EXISTS projects_slug_key`);
    await q.query(`DELETE FROM projects WHERE client_id IS NULL`);
    await q.query(`ALTER TABLE projects ALTER COLUMN client_id SET NOT NULL`);
    for (const column of [
      'position',
      'sections',
      'stack',
      'scope',
      'results',
      'solution',
      'challenge',
      'overview',
      'services',
      'industry_key',
      'industry',
      'slug',
    ]) {
      await q.query(`ALTER TABLE projects DROP COLUMN IF EXISTS ${column}`);
    }
  }
}

interface DbProject {
  id: string;
  project_name: string;
  work_id: string | null;
  slug: string | null;
  sections: unknown[] | null;
}

interface DbWork {
  id: string;
  title: string;
  info: { heading?: string; details?: string; img?: string }[] | null;
  project_id: string | null;
  is_active: boolean;
}

/** Same slug rule as the website and src/common/content-slug.ts; inlined so the migration never changes with app code. */
const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item';

const sectionsOf = (works: DbWork[]) =>
  works
    .flatMap((work) => work.info ?? [])
    .map((s) => ({ heading: (s.heading ?? '').trim(), details: (s.details ?? '').trim(), img: (s.img ?? '').trim() }))
    .filter((s) => s.heading || s.details || s.img)
    .map((s) => ({ heading: s.heading || 'Overview', details: s.details || s.heading, ...(s.img ? { img: s.img } : {}) }));

/** Copied from Meca-UI src/data/projects.ts as it was when this migration was written. */
const BUILT_IN = [
  {
    slug: 'thangavel-textile',
    client: 'Thangavel Textile',
    industry: 'Textiles',
    industryKey: 'textiles',
    services: ['web-development', 'ecommerce-development'],
    summary: 'Website and online storefront for a textile business — product catalogue, enquiries and ordering.',
    overview:
      'A textile website with e-commerce, giving the business a professional online presence and a way for customers to browse the product range and order online.',
    scope: ['Website design & development', 'E-commerce storefront', 'Product catalogue', 'Responsive build'],
  },
  {
    slug: 'svn-enterprises',
    client: 'SVN Enterprises',
    industry: 'Industrial machinery',
    industryKey: 'manufacturing',
    services: ['web-development'],
    summary: 'Corporate website presenting an industrial machinery business and its product range.',
    overview:
      'An industrial machinery website that presents the company and its machines clearly to prospective buyers and makes it straightforward to send an enquiry.',
    scope: ['Corporate website', 'Product presentation', 'Enquiry flow', 'Responsive build'],
  },
  {
    slug: 'jai-export-enterprises',
    client: 'Jai Export Enterprises',
    industry: 'Home textile exports',
    industryKey: 'textiles',
    services: ['web-development'],
    summary: 'Export-focused website showcasing a home textile range to international buyers.',
    overview:
      'A home textile export website built to present the product range and company to buyers overseas, with a clear route to start a trade enquiry.',
    scope: ['Website design & development', 'Product range showcase', 'Buyer enquiry flow', 'Responsive build'],
  },
  {
    slug: 'little-mahilam-preschool',
    client: 'Little Mahilam Preschool',
    industry: 'Education',
    industryKey: 'education',
    services: ['web-development', 'custom-software'],
    summary: 'Preschool website with a management system for day-to-day school administration.',
    overview: "A website for a preschool, paired with a management system that supports the school's day-to-day administration.",
    scope: ['School website', 'Management system', 'Admissions information', 'Responsive build'],
  },
  {
    slug: 'rms-textile-mills',
    client: 'RMS Textile Mills',
    industry: 'Textile manufacturing',
    industryKey: 'textiles',
    services: ['web-development'],
    summary: 'Website for a textile manufacturing business, presenting the company and its capabilities.',
    overview: 'A textile manufacturing website that introduces the mill, its capabilities and its products to customers and partners.',
    scope: ['Corporate website', 'Capabilities presentation', 'Enquiry flow', 'Responsive build'],
  },
];
