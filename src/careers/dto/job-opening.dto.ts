import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Trim, TrimToNull } from '../../common/transforms';

export class CreateJobOpeningDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Job title is required' })
  @MaxLength(100)
  title: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Team is required' })
  @MaxLength(80)
  team: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Job type is required' })
  @MaxLength(40)
  type?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Location is required' })
  @MaxLength(100)
  location?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  experience?: string;

  @IsOptional()
  @TrimToNull()
  @IsString()
  image?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Summary is required' })
  @MaxLength(600, { message: 'Summary must be 600 characters or fewer' })
  summary: string;

  @IsOptional()
  @Trim()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  responsibilities?: string[];

  @IsOptional()
  @Trim()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  requirements?: string[];

  @IsOptional()
  @Trim()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  nice_to_have?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'Position must be 1 or greater' })
  position?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateJobOpeningDto extends PartialType(CreateJobOpeningDto) {}
