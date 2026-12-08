import { Check, Column, Entity, Index } from 'typeorm';
import { TimestampedEntity } from '../../common/base.entity';

/** An open role shown on the website's Careers page. */
@Entity('job_openings')
@Index('job_openings_order_idx', ['position', 'createdAt'])
@Check('"position" > 0')
export class JobOpening extends TimestampedEntity {
  @Column({ length: 100 })
  title: string;

  /** e.g. "Engineering", "Sales & Client Relations". */
  @Column({ length: 80 })
  team: string;

  /** e.g. "Full-time", "Internship". */
  @Column({ length: 40, default: 'Full-time' })
  type: string;

  /** e.g. "On-site · Coimbatore". */
  @Column({ length: 100, default: 'On-site · Coimbatore' })
  location: string;

  /** e.g. "1–3 years", "Freshers welcome". */
  @Column({ type: 'varchar', length: 80, default: '' })
  experience: string;

  /** Card photo; the website uses a default team photo when empty. */
  @Column({ type: 'varchar', nullable: true })
  image: string | null;

  @Column({ length: 600 })
  summary: string;

  @Column('text', { array: true, default: '{}' })
  responsibilities: string[];

  @Column('text', { array: true, default: '{}' })
  requirements: string[];

  @Column('text', { array: true, default: '{}' })
  nice_to_have: string[];

  /** Display order: 1 shows first. */
  @Column('integer', { default: 1 })
  position: number;

  @Column({ default: true })
  is_active: boolean;
}
