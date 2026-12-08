import { ProjectMedia } from '../projects/entities/project-media.entity';
import { Admin } from '../admins/entities/admin.entity';
import { PasswordReset } from '../auth/entities/password-reset.entity';
import { Banner } from '../banners/entities/banner.entity';
import { Blog } from '../blogs/entities/blog.entity';
import { Client } from '../clients/entities/client.entity';
import { Enquiry } from '../enquiries/entities/enquiry.entity';
import { Newsletter } from '../newsletters/entities/newsletter.entity';
import { SitePreview } from '../previews/entities/site-preview.entity';
import { Project } from '../projects/entities/project.entity';
import { Review } from '../reviews/entities/review.entity';
import { SiteSetting } from '../settings/entities/site-setting.entity';
import { ThirukkuralChapter } from '../thirukkural/entities/thirukkural-chapter.entity';
import { Thirukkural } from '../thirukkural/entities/thirukkural.entity';
import { TeamMember } from '../team/entities/team-member.entity';
import { JobOpening } from '../careers/entities/job-opening.entity';
import { JobApplication } from '../careers/entities/job-application.entity';
import { Work } from '../works/entities/work.entity';

/** Every TypeORM entity, shared by the Nest app and the CLI data source (migrations, seeds). */
export const ENTITIES = [
  Admin,
  PasswordReset,
  Blog,
  Client,
  Review,
  Project,
  ProjectMedia,
  Work,
  Banner,
  Enquiry,
  Newsletter,
  SitePreview,
  SiteSetting,
  ThirukkuralChapter,
  Thirukkural,
  TeamMember,
  JobOpening,
  JobApplication,
];
