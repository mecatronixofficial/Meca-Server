import { Column, Entity, Index } from 'typeorm';
import { TimestampedEntity } from '../../common/base.entity';

export interface BlogSection {
  heading?: string;
  content?: string;
  image?: string;
}

@Entity('blogs')
export class Blog extends TimestampedEntity {
  @Index('blogs_name_idx')
  @Column()
  blog_name: string;

  @Column('text', { array: true, default: '{}' })
  blog_images: string[];

  @Column({ type: 'varchar', length: 250 })
  short_description: string;

  @Column({ type: 'jsonb', default: [] })
  blog_descriptions: BlogSection[];

  /** Shown on the website's article cards and used for its category filter. Empty = "From the team". */
  @Column({ type: 'varchar', length: 60, default: '' })
  category: string;

  /** Slug of the related service on the website (e.g. "erp-development"), linked from the article. */
  @Column({ type: 'varchar', length: 60, default: '' })
  service: string;

  /** Leads the website's /blogs page. When several are featured, the newest wins. */
  @Column({ default: false })
  is_featured: boolean;

  @Index('blogs_active_idx')
  @Column({ default: true })
  is_active: boolean;
}
