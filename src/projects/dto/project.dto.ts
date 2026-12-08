import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Trim, TrimToNull } from '../../common/transforms';
import { ScreenshotDto, VideoDto } from './project-media.dto';

/** Website industry filters (Meca-UI src/data/industries.ts) and "other"; empty works it out from the industry name. */
export const INDUSTRY_KEYS = [
  '',
  'textiles',
  'manufacturing',
  'retail',
  'ecommerce',
  'education',
  'logistics',
  'professional-services',
  'startups',
  'other',
] as const;

/** Website services (Meca-UI src/data/services.ts). */
export const SERVICE_SLUGS = [
  'web-development',
  'custom-software',
  'mobile-app-development',
  'ecommerce-development',
  'erp-development',
  'ai-automation',
] as const;

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ProjectSectionDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Each section needs a heading' })
  @MaxLength(120)
  heading: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Each section needs some details' })
  @MaxLength(4000)
  details: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  img?: string;
}

export class CreateProjectDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Project name is required' })
  @MaxLength(100)
  project_name: string;

  /** Website address (/work/<slug>); made from the name when left out. */
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  @Matches(SLUG_PATTERN, { message: 'Use lower-case letters, numbers and dashes for the web address, e.g. sri-textiles-erp' })
  slug?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  project_image?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Short description is required' })
  @MaxLength(250)
  short_description: string;

  @IsOptional()
  @Trim()
  @ValidateIf((_, value) => value !== '')
  @IsUrl({ require_protocol: false }, { message: 'Please enter a valid website link' })
  @MaxLength(300)
  project_url?: string;

  @IsOptional()
  @TrimToNull()
  @ValidateIf((_, value) => value !== null)
  @IsUUID('4', { message: 'Invalid client reference' })
  client_id?: string | null;

  @IsOptional()
  @TrimToNull()
  @ValidateIf((_, value) => value !== null)
  @IsUUID('4', { message: 'Invalid work reference' })
  work_id?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  industry?: string;

  @IsOptional()
  @IsIn(INDUSTRY_KEYS, { message: 'Choose a valid industry filter' })
  industry_key?: string;

  @IsOptional()
  @IsArray()
  @IsIn(SERVICE_SLUGS, { each: true, message: 'Choose valid services' })
  services?: string[];

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(4000)
  overview?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(4000)
  challenge?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(4000)
  solution?: string;

  @IsOptional()
  @Trim()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  results?: string[];

  @IsOptional()
  @Trim()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  scope?: string[];

  @IsOptional()
  @Trim()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  stack?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ProjectSectionDto)
  sections?: ProjectSectionDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  position?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  /** Screenshots (first is the cover); saved with the project when given. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ScreenshotDto)
  images?: ScreenshotDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => VideoDto)
  videos?: VideoDto[];
}

export class UpdateProjectDto extends PartialType(CreateProjectDto) {}

export class ReorderProjectsDto {
  @IsArray()
  @ArrayMaxSize(500)
  @IsUUID('4', { each: true, message: 'Invalid project reference' })
  ids: string[];
}
