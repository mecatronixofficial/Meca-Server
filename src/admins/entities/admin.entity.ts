import { Column, Entity, Unique } from 'typeorm';
import type { AdminPage } from '../../common/admin-pages';
import { TimestampedEntity } from '../../common/base.entity';

export enum AdminRole {
  ADMIN = 'admin',
  SUPERADMIN = 'superadmin',
}

@Entity('admins')
@Unique('admins_email_key', ['email'])
export class Admin extends TimestampedEntity {
  @Column({ nullable: true })
  img?: string;

  @Column({ length: 100 })
  name: string;

  @Column()
  email: string;

  @Column()
  phone: string;

  /** Never selected by default; load explicitly with `addSelect('a.password')`. */
  @Column({ select: false })
  password: string;

  @Column({ type: 'varchar', default: AdminRole.ADMIN })
  role: AdminRole;

  /** Pages this admin may use. NULL means every page (accounts created before page access existed). Ignored for superadmins. */
  @Column({ type: 'jsonb', nullable: true, default: null })
  permissions: AdminPage[] | null;
}
