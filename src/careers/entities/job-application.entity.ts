import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TimestampedEntity } from '../../common/base.entity';
import { JobOpening } from './job-opening.entity';

/** Where an application is in the hiring process (set in mec-admin). */
export const APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'rejected', 'hired'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/** A job application sent from the website's Careers page. */
@Entity('job_applications')
@Index('job_applications_created_idx', ['createdAt'])
@Check(`"status" IN (${APPLICATION_STATUSES.map((s) => `'${s}'`).join(', ')})`)
export class JobApplication extends TimestampedEntity {
  /** The role applied for; null for a general application, or once the role is deleted. */
  @Index('job_applications_opening_idx')
  @Column({ type: 'uuid', nullable: true })
  job_opening_id: string | null;

  @ManyToOne(() => JobOpening, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'job_opening_id' })
  job_opening?: JobOpening | null;

  /** The role's title when they applied (kept if the role is renamed or deleted). */
  @Column({ length: 100 })
  role_title: string;

  @Column({ length: 100 })
  name: string;

  @Index('job_applications_email_idx')
  @Column({ length: 200 })
  email: string;

  @Column({ length: 30 })
  phone: string;

  /** Where they live now, e.g. "Coimbatore". */
  @Column({ type: 'varchar', length: 100, default: '' })
  city: string;

  /** e.g. "Fresher", "1–3 years". */
  @Column({ type: 'varchar', length: 40, default: '' })
  experience: string;

  /** e.g. "Immediate", "30 days". */
  @Column({ type: 'varchar', length: 40, default: '' })
  notice_period: string;

  /** LinkedIn, GitHub, Behance or portfolio link. */
  @Column({ type: 'varchar', length: 300, default: '' })
  portfolio_url: string;

  /** Uploaded CV (PDF) in R2, or null when they'll share it later. */
  @Column({ type: 'varchar', nullable: true })
  resume_url: string | null;

  /** Why they're a good fit. */
  @Column({ type: 'varchar', length: 3000, default: '' })
  cover_letter: string;

  @Index('job_applications_status_idx')
  @Column({ type: 'varchar', length: 20, default: 'new' })
  status: ApplicationStatus;

  /** Internal notes from the team; never shown to the applicant. */
  @Column({ type: 'varchar', length: 2000, default: '' })
  notes: string;
}
