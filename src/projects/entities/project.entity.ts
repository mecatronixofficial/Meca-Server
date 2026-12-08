import { Column, Entity, Index, JoinColumn, ManyToOne, Relation } from 'typeorm';
import { Client } from '../../clients/entities/client.entity';
import { TimestampedEntity } from '../../common/base.entity';
import { Work } from '../../works/entities/work.entity';

/** One case-study section: a heading, a paragraph and an optional screenshot. */
export interface ProjectSection {
  heading: string;
  details: string;
  img?: string;
}

/**
 * A client work shown on the website (/work and /work/:slug). Holds everything the website
 * shows for it; screenshots and videos live in `project_media` under the same slug.
 */
@Entity('projects')
export class Project extends TimestampedEntity {
  @Index('projects_name_idx')
  @Column()
  project_name: string;

  /** Website address: /work/<slug>. Set from the name on create and kept when the name changes. */
  @Index('projects_slug_key', { unique: true })
  @Column({ type: 'varchar', length: 80 })
  slug: string;

  /** Card image; kept in step with the first screenshot. */
  @Column({ default: '' })
  project_image: string;

  @Column({ type: 'varchar', length: 250 })
  short_description: string;

  @Column({ default: '' })
  project_url: string;

  @Index('projects_client_idx')
  @Column('uuid', { nullable: true })
  client_id?: string | null;

  @ManyToOne(() => Client, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'client_id', foreignKeyConstraintName: 'projects_client_id_fkey' })
  client?: Relation<Client> | null;

  /** Legacy link to a separate case study (works table). New case studies use `sections`. */
  @Index('projects_work_idx')
  @Column('uuid', { nullable: true })
  work_id?: string | null;

  @ManyToOne(() => Work, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'work_id', foreignKeyConstraintName: 'projects_work_fk' })
  work?: Relation<Work> | null;

  /** Industry as shown on the website, e.g. "Home textile exports". */
  @Column({ type: 'varchar', length: 80, default: '' })
  industry: string;

  /** Industry filter on the website (Meca-UI src/data/industries.ts slug or "other"); empty means "work it out from `industry`". */
  @Column({ type: 'varchar', length: 40, default: '' })
  industry_key: string;

  /** Service slugs (Meca-UI src/data/services.ts). */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  services: string[];

  @Column({ type: 'text', default: '' })
  overview: string;

  @Column({ type: 'text', default: '' })
  challenge: string;

  @Column({ type: 'text', default: '' })
  solution: string;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  results: string[];

  /** What was delivered, e.g. "E-commerce storefront". */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  scope: string[];

  /** Technologies used. */
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  stack: string[];

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  sections: ProjectSection[];

  /** Display order on the website: lower first. */
  @Column({ type: 'int', default: 0 })
  position: number;

  @Index('projects_active_idx')
  @Column({ default: true })
  is_active: boolean;
}
