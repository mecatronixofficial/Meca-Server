import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';
import { ListQueryDto } from '../../common/pagination';
import { Trim, TrimLower, TrimToNull } from '../../common/transforms';
import { APPLICATION_STATUSES, type ApplicationStatus } from '../entities/job-application.entity';

/** Public application form (multipart: these fields plus an optional `resume` PDF). */
export class CreateJobApplicationDto {
  /** The role applied for; omit for a general application. */
  @IsOptional()
  @TrimToNull()
  @IsUUID('4', { message: 'Unknown role' })
  job_opening_id?: string | null;

  @Trim()
  @IsString()
  @MinLength(2, { message: 'Please enter your full name' })
  @MaxLength(100)
  name: string;

  @TrimLower()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @MaxLength(200)
  email: string;

  @Trim()
  @IsString()
  @Matches(/^\+?[\d\s()-]{7,20}$/, { message: 'Please provide a valid phone number' })
  phone: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  experience?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  notice_period?: string;

  @IsOptional()
  @TrimToNull()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true }, { message: 'Please provide a full link starting with https://' })
  @MaxLength(300)
  portfolio_url?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Please tell us a little about yourself' })
  @MaxLength(3000)
  cover_letter: string;
}

/** What the team can change from mec-admin. */
export class UpdateJobApplicationDto {
  @IsOptional()
  @IsIn(APPLICATION_STATUSES)
  status?: ApplicationStatus;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class JobApplicationQueryDto extends ListQueryDto {
  @IsOptional()
  @IsIn(APPLICATION_STATUSES)
  status?: ApplicationStatus;

  /** Applications for one role. */
  @IsOptional()
  @IsUUID('4')
  job_opening_id?: string;
}
