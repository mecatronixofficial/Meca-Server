import { PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Trim } from '../../common/transforms';

export class BlogSectionDto {
  @IsOptional() @Trim() @IsString() heading?: string;
  @IsOptional() @Trim() @IsString() content?: string;
  @IsOptional() @Trim() @IsString() image?: string;
}

export class CreateBlogDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Blog name is required' })
  blog_name: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'At least one image must be uploaded' })
  @IsString({ each: true })
  blog_images: string[];

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Short description is required' })
  @MaxLength(250)
  short_description: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BlogSectionDto)
  blog_descriptions?: BlogSectionDto[];

  /** The admin sends null to clear it; stored as "". */
  @IsOptional()
  @Transform(({ value }) => (value === null ? '' : typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(60)
  category?: string;

  /** The admin sends null to clear it; stored as "". */
  @IsOptional()
  @Transform(({ value }) => (value === null ? '' : typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(60)
  service?: string;

  @IsOptional()
  @IsBoolean()
  is_featured?: boolean;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateBlogDto extends PartialType(CreateBlogDto) {}
