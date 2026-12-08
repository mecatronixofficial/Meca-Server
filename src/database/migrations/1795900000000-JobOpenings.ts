import { MigrationInterface, QueryRunner } from 'typeorm';

/** Open roles shown on the website's Careers page. */
export class JobOpenings1795900000000 implements MigrationInterface {
  name = 'JobOpenings1795900000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `CREATE TABLE IF NOT EXISTS job_openings(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now(),
        title varchar(100) NOT NULL,
        team varchar(80) NOT NULL,
        type varchar(40) NOT NULL DEFAULT 'Full-time',
        location varchar(100) NOT NULL DEFAULT 'On-site · Coimbatore',
        experience varchar(80) NOT NULL DEFAULT '',
        image varchar,
        summary varchar(600) NOT NULL,
        responsibilities text[] NOT NULL DEFAULT '{}',
        requirements text[] NOT NULL DEFAULT '{}',
        nice_to_have text[] NOT NULL DEFAULT '{}',
        position integer NOT NULL DEFAULT 1 CHECK (position > 0),
        is_active boolean NOT NULL DEFAULT true
      )`,
    );
    await q.query(`CREATE INDEX IF NOT EXISTS job_openings_order_idx ON job_openings(position, "createdAt")`);

    // The roles the website listed before careers moved to the admin panel, so /careers
    // keeps them after this deploys. Only when the table is empty (never re-adds deleted roles).
    const [{ count }] = (await q.query(`SELECT count(*)::int AS count FROM job_openings`)) as { count: number }[];
    if (count > 0) return;
    for (const [i, role] of SEED_ROLES.entries()) {
      await q.query(
        `INSERT INTO job_openings(title, team, type, location, experience, image, summary, responsibilities, requirements, nice_to_have, position)
         VALUES ($1, $2, 'Full-time', 'On-site · Coimbatore', $3, $4, $5, $6, $7, $8, $9)`,
        [role.title, role.team, role.experience, role.image, role.summary, role.responsibilities, role.requirements, role.nice_to_have, i + 1],
      );
    }
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS job_openings`);
  }
}

/** Images are website paths (Meca-UI public/assets/careers); the admin shows them via the site URL. */
const SEED_ROLES = [
  {
    title: 'Telecalling Executive',
    team: 'Sales & Client Relations',
    experience: '0–2 years · Freshers welcome',
    image: '/assets/careers/telecalling.jpg',
    summary:
      'Be the first voice businesses hear from Mecatronix. Reach out to prospective clients, understand what they need and book conversations with our project team.',
    responsibilities: [
      'Call and follow up with leads from enquiries, campaigns and referrals',
      'Explain our services — websites, software, apps and ERP — in simple, friendly terms',
      'Book meetings and demos for the project team and keep the lead sheet up to date',
      'Follow up on proposals and note client questions and feedback',
      'Share a short daily report of calls and outcomes',
    ],
    requirements: [
      'Clear spoken Tamil and English',
      'A confident, polite and patient phone manner',
      'Basic computer skills: email, Google Sheets or Excel',
      'Graduate, or in the final year of a degree',
    ],
    nice_to_have: ['Previous calling, sales or customer support experience', 'Hindi or another Indian language', 'Interest in technology and how businesses work'],
  },
  {
    title: 'Graphic Designer',
    team: 'Design',
    experience: '1–3 years',
    image: '/assets/careers/graphic-designer.jpg',
    summary:
      'Shape how our clients look online — website visuals, brand identities, social media creatives and interface mockups, working closely with our developers.',
    responsibilities: [
      'Design social media creatives, banners, brochures and presentations',
      'Create brand identities for clients: logos, colour palettes and typography',
      'Prepare website and app interface visuals in Figma with the development team',
      'Edit and retouch photos; create simple motion graphics for social media',
      'Keep design files organised, consistent and on brand',
    ],
    requirements: [
      'A portfolio that shows your best work',
      'Figma, plus Photoshop and Illustrator (or equivalents)',
      'A strong eye for layout, typography and colour',
      'Comfortable taking feedback and meeting deadlines',
    ],
    nice_to_have: ['After Effects or other motion tools', 'A basic understanding of how websites are built (HTML/CSS)', 'UI/UX design experience'],
  },
  {
    title: 'Full Stack Developer',
    team: 'Engineering',
    experience: '1–4 years',
    image: '/assets/careers/full-stack.jpg',
    summary: 'Build the websites, business systems and apps our clients run on — from the database to the interface — on a modern, typed stack.',
    responsibilities: [
      'Build features with Next.js, React, TypeScript and Tailwind CSS',
      'Design and build REST APIs with Node.js / NestJS and PostgreSQL or MongoDB',
      'Turn designs into fast, responsive and accessible interfaces',
      'Write clean, typed, reviewed code in Git',
      'Deploy and look after projects on Vercel, Cloudflare and managed cloud hosting',
    ],
    requirements: [
      'Solid JavaScript and TypeScript, and hands-on React',
      'Experience with Node.js and SQL or NoSQL databases',
      'Comfortable with Git and pull-request reviews',
      'Clear communication and a problem-solving mindset',
    ],
    nice_to_have: ['Next.js App Router', 'NestJS', 'React Native', 'Automated testing'],
  },
];
