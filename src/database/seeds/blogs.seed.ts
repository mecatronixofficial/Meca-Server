import { Repository } from 'typeorm';
import { Blog, BlogSection } from '../../blogs/entities/blog.entity';

/**
 * Launch articles for the website's /blogs page, written by the Mecatronix team.
 *
 * Section `content` is plain text read by the website (Meca-UI src/lib/content.ts): blank lines
 * separate blocks, "- " lines make a bullet list, "1. " lines a numbered list, a "### " line a
 * sub-heading and "> " a closing note. Images are the website's own /assets, by absolute URL so
 * the admin panel's thumbnails load too.
 */

const asset = (siteUrl: string, path: string) => `${siteUrl}/assets/${path}`;

interface SeedBlog {
  blog_name: string;
  short_description: string;
  /** Cover first, then any extra images (shown after the article). Paths under /assets. */
  images: string[];
  /** Publication date (India) shown on the site. */
  published: string;
  category: string;
  /** Related service slug on the website. */
  service: string;
  sections: (Omit<BlogSection, 'image'> & { image?: string })[];
}

export const SEED_BLOGS: SeedBlog[] = [
  {
    blog_name: 'How custom ERP software improves business operations',
    short_description:
      'What a custom ERP actually changes day to day for manufacturers and trading businesses, and how to start without a risky, all-at-once implementation.',
    images: ['blog/erp-dashboard.jpg'],
    published: '2026-10-14',
    category: 'ERP & Operations',
    service: 'erp-development',
    sections: [
      {
        content: `Most growing businesses don't decide to need an ERP. They notice symptoms first: stock figures nobody fully trusts, invoices raised days after goods leave, production updates that arrive by phone call, and an owner who can only get a clear picture by asking three different people.

An ERP (enterprise resource planning) system addresses those symptoms by connecting the stages of your operation in one place. A custom ERP does it around the way your business already works, rather than asking your team to adopt someone else's process.`,
      },
      {
        heading: 'What changes when operations are connected',
        content: `The core benefit of an ERP is simple: information is entered once, at the point where it happens, and then flows to everyone who needs it. That single change has effects across the business.

### Inventory you can rely on
When purchases, production consumption and dispatches all update stock automatically, inventory figures stop drifting away from reality. Teams spend less time on manual counts and reconciliation, and purchase decisions are based on actual levels rather than estimates.

### Production you can see
Job cards and production stages recorded in the system give managers a live view of what is being made, where work is waiting and what will be ready for dispatch. Delays become visible early, while there is still time to act.

### Faster billing and better cash flow
When a dispatch can generate an invoice directly from the sales order and delivery details, billing happens the same day instead of being batched at the end of the week. Outstanding payments are easier to track and follow up.

### Reports without the spreadsheet marathon
Because the data is already structured, reports on sales, stock, production output and receivables can be generated on demand. Owners and managers see the numbers they need without waiting for someone to compile them.`,
      },
      {
        heading: 'Why custom instead of off-the-shelf?',
        content: `Packaged ERP products work well for businesses whose processes match the software's assumptions. Many small and mid-sized manufacturers, especially in sectors like textiles, have specific ways of handling lots, job work, costing or approvals that generic software struggles with.

- A custom ERP includes only the modules and fields you actually use, which makes it easier for staff to adopt.
- Screens can use your terminology and follow your sequence of work.
- It can integrate with the tools you already rely on, such as your accounting software.
- You can extend it as the business changes, without waiting for a vendor's roadmap.

Custom is not automatically the right answer. If a well-supported product fits your process with little configuration, it may be the better choice. The decision should come from mapping your real workflow first.`,
        image: 'blog/erp-warehouse.jpg',
      },
      {
        heading: 'Start with one module, not the whole system',
        content: `The most common reason ERP projects struggle is trying to change everything at once. A phased approach reduces risk and gets value into the business sooner.

1. Map the workflow. Walk through each department and document how work and information actually move, including the exceptions.
2. Pick the biggest bottleneck. For many businesses this is inventory or production tracking.
3. Build and pilot that module with the people who will use it every day, and refine it based on their feedback.
4. Migrate master data carefully (items, customers, suppliers and opening balances) and validate it with your team.
5. Extend into the next module once the first is part of daily routine.`,
      },
      {
        heading: 'Signs your business is ready',
        content: `- The same data is typed into more than one spreadsheet or system.
- You can't answer "how much stock do we have?" without someone checking.
- Invoicing lags behind dispatch.
- Decisions wait for reports to be prepared manually.
- New staff take a long time to learn informal processes.

> If several of these sound familiar, a short discovery exercise is usually enough to tell whether a custom ERP, an existing product or a smaller targeted tool is the right next step.`,
      },
    ],
  },
  {
    blog_name: 'Why Next.js is a strong choice for modern business websites',
    short_description:
      'Speed, search visibility and room to grow: a practical look at what Next.js offers business websites, and when a simpler option is enough.',
    images: ['blog/nextjs-workspace.jpg'],
    published: '2026-10-14',
    category: 'Web Development',
    service: 'web-development',
    sections: [
      {
        content: `A business website has three jobs: be found, be trusted and make it easy to take the next step. The framework it's built on affects all three, through how fast pages load, how well search engines can read them and how easily the site can grow into something more.

Next.js is a React framework that has become a common foundation for business websites and web applications. It is also what we build this website on. Here is what it offers in practical terms.`,
      },
      {
        heading: 'Pages that load quickly',
        content: `Next.js can render pages on the server or at build time, so visitors receive ready-to-display HTML instead of waiting for JavaScript to assemble the page in their browser. Combined with automatic image optimisation, font optimisation and code splitting, this makes it practical to hit Google's Core Web Vitals targets.

Speed matters most on mobile. Many visitors arrive on mid-range phones and variable connections, and a page that takes several seconds to become usable loses a meaningful share of them before they read a word.`,
      },
      {
        heading: 'Content search engines can read',
        content: `Because pages are delivered as complete HTML, search engines can index the content reliably. Next.js also provides built-in support for the technical SEO details that are easy to get wrong:

- Unique titles, descriptions and canonical URLs for every page.
- Automatically generated sitemaps and robots rules.
- Open Graph images for link previews on social platforms and messaging apps.
- Structured data (JSON-LD) that describes your business, services and articles.
- Permanent redirects that preserve rankings when URLs change.`,
        image: 'blog/nextjs-code.jpg',
      },
      {
        heading: 'A website that can become an application',
        content: `Many businesses start with a marketing site and later need more: a customer portal, product configurator, booking flow or dashboard. With Next.js these can be added to the same codebase, sharing design components and infrastructure, instead of being built as a separate system.`,
      },
      {
        heading: 'Flexible content management',
        content: `Next.js doesn't dictate where content lives. Text and images can be stored in a headless CMS that your team edits through a friendly interface, in a database behind a custom admin panel, or directly in the codebase for sites that change rarely. The choice can be made based on how often you publish.`,
      },
      {
        heading: 'When something simpler is enough',
        content: `Not every website needs a framework. A single landing page that rarely changes, or a blog run entirely by a marketing team, might be well served by a hosted website builder. The trade-offs to consider are control over performance and SEO, design flexibility, and whether the site will need to grow into an application.`,
      },
      {
        heading: 'What to ask your web development partner',
        content: `1. How will pages be rendered, and what are the expected Core Web Vitals on mobile?
2. How will my team update content?
3. What happens to my existing URLs and rankings?
4. Where will the site be hosted, and will the accounts be in my company's name?
5. How easily can the site be extended later?

> A good answer to these questions matters more than the framework name. Next.js is a strong default because it makes good answers easier to achieve.`,
      },
    ],
  },
  {
    blog_name: 'How to choose the right technology stack for a business application',
    short_description:
      "A non-technical guide to the decisions behind a business application's technology stack, and the questions that matter more than trends.",
    images: ['blog/stack-laptop.jpg'],
    published: '2026-10-14',
    category: 'Engineering',
    service: 'custom-software',
    sections: [
      {
        content: `When you commission a business application (an internal system, a customer portal, a mobile app) you'll hear about its "stack": the languages, frameworks, databases and hosting it's built on. These choices are technical, but their consequences are business ones: cost, speed of delivery, reliability and how easy it will be to find people to maintain the software in future.

You don't need to be an engineer to ask the right questions. Here is a practical way to think about it.`,
      },
      {
        heading: 'Start from the problem, not the technology',
        content: `The right stack depends on what the application must do. Before any technology is discussed, it helps to be clear about:

- Who will use it (customers, staff, partners) and on which devices.
- How many users and how much data you expect in the next few years.
- Which existing systems it must connect to.
- Whether it must work offline or in low-connectivity environments.
- Any regulatory, data-location or security requirements.`,
        image: 'blog/stack-backend.jpg',
      },
      {
        heading: 'The main layers of a stack',
        content: `### Frontend: what users see
For web applications, React-based frameworks such as Next.js are a widely used, well-supported choice. For mobile, cross-platform tools such as React Native let one codebase serve both Android and iOS. Using the same language across web and mobile, typically TypeScript, reduces duplication.

### Backend: the business logic
The backend enforces rules, processes data and connects to other systems. Node.js with a structured framework like NestJS is a common choice that shares TypeScript with the frontend. The most important qualities are clarity of structure and testability, not novelty.

### Database: where data lives
Business data with relationships (customers, orders, invoices, stock) usually belongs in a relational database such as PostgreSQL, which protects consistency. Document databases such as MongoDB suit flexible or rapidly changing data structures. Many systems use one primary database and add others only for specific needs.

### Hosting and deployment
Managed platforms reduce the operational work of running servers. What matters is reliability, backups, monitoring, and that accounts are owned by your company.`,
      },
      {
        heading: 'Five questions that matter more than trends',
        content: `1. Is it mature and widely used? Popular, well-documented technologies are easier to maintain and hire for.
2. Does it fit the team? A stack your developers know well will be built faster and with fewer mistakes.
3. Is it appropriately simple? Fewer moving parts mean fewer things to break. Complexity should be justified by a real requirement.
4. Can it integrate? Check that it works well with the payment, accounting, messaging or ERP systems you rely on.
5. What is the long-term cost? Consider hosting, licences and maintenance over several years, not just the initial build.`,
      },
      {
        heading: 'Red flags',
        content: `- A technology chosen mainly because it is new or fashionable.
- An architecture far more complex than the problem, for example many separate services for a small internal tool.
- Proprietary platforms that make it difficult to move your data or code later.
- No clear plan for backups, monitoring and security updates.

> The best stack is usually a boring one: proven technologies, combined simply, chosen to fit the problem and the people who will maintain it.`,
      },
    ],
  },
  {
    blog_name: 'How we run a software project at Mecatronix: from discovery to launch',
    short_description:
      'The six stages every Mecatronix project goes through, what you receive at each one, and what we need from you to keep the work moving.',
    images: ['why/team.jpg'],
    published: '2026-11-05',
    category: 'Inside Mecatronix',
    service: 'custom-software',
    sections: [
      {
        content: `Software projects rarely fail because of code. They fail because the wrong thing was built, because nobody could see progress until it was too late, or because launch day arrived without a plan for what comes next.

Our process is designed around those risks. Every project, from a company website to a custom ERP, moves through the same six stages. The depth of each stage changes with the size of the project; the order does not.`,
      },
      {
        heading: '1. Discovery',
        content: `We start with conversations, not code. We learn how your business works today, who will use the software, what is slowing you down and what a successful outcome looks like in practical terms.

- What you receive: a requirements summary, a map of users and stakeholders, and agreed success measures.
- What we need from you: time with the people who do the work, plus any existing documents, spreadsheets or systems.`,
      },
      {
        heading: '2. Planning and strategy',
        content: `We turn discovery into a plan: the scope of the first release, how the system will be structured, which technologies fit, and the milestones you can expect. You know what is being built and why before development begins.

- What you receive: a scope and milestone plan, an architecture outline, and an estimate with a timeline.
- What we need from you: decisions on priorities and sign-off on the scope for the first release.`,
      },
      {
        heading: '3. UI/UX design',
        content: `We design the screens your users will work with, starting from the most important journeys. Prototypes let you click through flows and give feedback while changes are still quick and inexpensive.

- What you receive: user flows, interface designs and a clickable prototype.
- What we need from you: feedback on prototypes, brand assets and content.`,
      },
      {
        heading: '4. Development',
        content: `We build in short cycles and show working software regularly. Code is typed, reviewed and structured to be maintained, by us or by your own team later.

- What you receive: working increments, regular demos, and source code in version control.
- What we need from you: availability for demos and timely answers to questions that come up.`,
      },
      {
        heading: '5. Quality assurance',
        content: `Each release is tested across devices and browsers, against real scenarios and edge cases. Before launch, you review the software on a staging environment that mirrors production.

- What you receive: a test checklist, a staging environment, and an issue log with fixes.
- What we need from you: user acceptance testing with real data and scenarios.`,
      },
      {
        heading: '6. Launch and support',
        content: `We handle deployment, domains and configuration, then monitor the system after go-live. An agreed support period covers fixes and adjustments, and we can plan further improvements together.

- What you receive: the production deployment, handover documentation and an agreed support period.
- What we need from you: final go-live approval and a point of contact for support.`,
      },
      {
        heading: 'Why we work this way',
        content: `Each stage ends with something you can see and approve, so decisions are made with evidence rather than assumptions. Building in increments means the most valuable part of the system reaches your team first, and changes of direction cost days rather than months.

> Planning a project? Send us a short description of what you want to change in your business. The first conversation is about the problem, not the technology.`,
      },
    ],
  },
  {
    blog_name: 'Software for textile businesses: from yarn lots to export dispatch',
    short_description:
      'Where software helps textile manufacturers and exporters in Coimbatore and Tamil Nadu: lot-wise stock, job work, buyer approvals, catalogues and dispatch.',
    images: ['industries/textiles.jpg'],
    published: '2026-11-20',
    category: 'Industries',
    service: 'erp-development',
    sections: [
      {
        content: `Textile businesses run on detail: counts, GSM, colours, lots and deadlines. A single order can pass through spinning, weaving or knitting, processing and job workers outside the factory before it is packed for a buyer in another country. Every handover is a chance for information to get lost.

We work with textile businesses from our studio in Coimbatore, and the same handful of problems comes up again and again. This article walks through them and the kind of software that addresses each one.`,
      },
      {
        heading: 'Stock that is tracked by lot, not just by item',
        content: `In textiles, "200 kg of 30s cotton yarn" is not enough information. Lots differ in shade and quality, and mixing them in one order can cause a rejection. Generic inventory software that tracks only items and quantities forces teams to keep lot details in a separate register.

A textile-aware system records every receipt, issue and return against its lot, so the team can see exactly which lots are in stock, where they are and which orders they are reserved for.`,
      },
      {
        heading: 'Production stages and job work',
        content: `Much of the work happens outside your own factory. Fabric goes out for dyeing, printing or stitching and comes back days later, sometimes in part shipments, sometimes with process loss.

- Job work delivery challans issued from the system, with quantities and lots attached.
- Pending returns visible per job worker, so follow-ups happen before deadlines slip.
- Received quantities and process loss recorded on return, keeping stock accurate.
- Each order's current stage visible to sales and management without a phone call.`,
      },
      {
        heading: 'Sampling and buyer approvals',
        content: `Export orders depend on approvals: lab dips, strike-offs, fit samples and pre-production samples. When approvals live in email threads, production can start on an unapproved shade, or wait days for a decision that has already been made.

Recording each sample, its status and the buyer's comments against the order gives merchandisers one place to check before anything moves to production.`,
      },
      {
        heading: 'A catalogue buyers can find',
        content: `For many exporters and B2B suppliers, the website is the first thing a new buyer sees. A clear product catalogue with counts, compositions, GSM ranges and certifications answers the questions buyers ask before they enquire, and good technical SEO helps them find you in the first place.

Where buyers reorder regularly, a wholesale ordering portal lets them see their price list, place orders and track status without waiting for a reply.`,
      },
      {
        heading: 'Export documentation and dispatch',
        content: `Packing lists, invoices and shipping documents draw on the same order, lot and carton details. When those details are already in the system, documents can be generated from them instead of retyped, which removes a common source of mismatches at the port.`,
      },
      {
        heading: 'Where to start',
        content: `You don't need to replace everything at once. Most textile businesses get the fastest return from one of these first:

1. Lot-wise yarn and fabric stock, if inventory figures are the main source of doubt.
2. Job work tracking, if outside processing is where orders get delayed.
3. A catalogue website, if winning new buyers is the priority.

> Every textile business handles lots, job work and approvals a little differently. We start by mapping how your orders actually move, then build around that process rather than forcing a template onto it.`,
      },
    ],
  },
  {
    blog_name: 'Practical AI and automation for small and mid-sized businesses',
    short_description:
      'Where automation and AI genuinely save time in a growing business, where simple rules are enough, and how to run a safe, measurable first pilot.',
    images: ['services/ai.jpg'],
    published: '2026-12-02',
    category: 'AI & Automation',
    service: 'ai-automation',
    sections: [
      {
        content: `Every business owner is being told to "use AI". Few are told where it will actually save time, or what it will cost if it gets something wrong.

In our experience, most automation value comes from simple things done reliably: data that moves between systems without retyping, reminders that go out on time, reports that build themselves. AI adds new possibilities on top of that, and it works best when it is applied carefully to the right problems.`,
      },
      {
        heading: 'Four signs you have work worth automating',
        content: `- Copy-paste operations: staff moving the same data between email, spreadsheets and software every day.
- Slow responses: customer questions and enquiries waiting hours for an answer that already exists somewhere.
- Documents to process: invoices, purchase orders and forms read and typed in by hand.
- Reports compiled manually: someone spends every Monday morning building the same summary.`,
      },
      {
        heading: 'Automation first, AI where it earns its place',
        content: `Many of these problems need no AI at all. A scheduled job, a webhook between two systems or a well-designed form solves them more cheaply and more predictably.

AI is the right tool when the input is unstructured or the task involves language:

### Document processing
Extracting supplier, amounts and line items from invoices and purchase orders, with low-confidence results sent to a person for review.

### Assistants that answer from your own content
A website or internal assistant that answers questions from your policies, product information and past answers, and hands over to your team when it cannot answer reliably.

### Classification and summaries
Sorting incoming enquiries by type and urgency, or summarising long email threads before a call.`,
      },
      {
        heading: 'Keeping it safe',
        content: `- Send the AI only the data it needs for the task, and nothing more.
- Use model providers that offer business data protections.
- Add access controls and logging, so you can see what was asked and answered.
- Keep a person in the loop wherever an error would be costly, such as payments or commitments to customers.`,
      },
      {
        heading: 'How to run a first pilot',
        content: `1. Find the hours. Review your workflows and pick one repetitive task where time is clearly being lost.
2. Agree the measure. Decide in advance what success looks like, such as processing time or manual steps removed.
3. Prove it small. Test the automation on real data with a small group before rolling it out.
4. Integrate. Connect the successful pilot into the systems your team already uses every day.
5. Monitor. Track accuracy, usage and cost, and tune the automation over time.

> Often simple automation solves most of the problem. We recommend AI only where it clearly adds value, and we'll tell you when it doesn't.`,
      },
    ],
  },
];

export type BlogSeedResult = { created: string[]; skipped: string[] };

/** Inserts the launch articles that aren't in the database yet (matched by title). Never updates or deletes. */
export async function seedBlogs(repo: Repository<Blog>, siteUrl: string): Promise<BlogSeedResult> {
  const base = siteUrl.replace(/\/+$/, '');
  const result: BlogSeedResult = { created: [], skipped: [] };

  for (const blog of SEED_BLOGS) {
    if (await repo.exists({ where: { blog_name: blog.blog_name } })) {
      result.skipped.push(blog.blog_name);
      continue;
    }
    await repo.save(
      repo.create({
        blog_name: blog.blog_name,
        short_description: blog.short_description,
        blog_images: blog.images.map((path) => asset(base, path)),
        blog_descriptions: blog.sections.map(({ image, ...section }) => ({
          ...section,
          ...(image ? { image: asset(base, image) } : {}),
        })),
        category: blog.category,
        service: blog.service,
        is_active: true,
        // Midday IST, so the date shown on the site is the intended one
        createdAt: new Date(`${blog.published}T12:00:00+05:30`),
      }),
    );
    result.created.push(blog.blog_name);
  }
  return result;
}
