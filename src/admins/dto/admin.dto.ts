import { PartialType } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsByteLength, IsEmail, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, Length, MinLength, ValidateIf } from 'class-validator';
import { ADMIN_PAGES, type AdminPage } from '../../common/admin-pages';
import { PASSWORD_MIN_LENGTH } from '../../common/passwords';
import { Trim, TrimLower } from '../../common/transforms';
import { AdminRole } from '../entities/admin.entity';

export class CreateAdminDto {
  @Trim()
  @IsString()
  @Length(2, 100)
  name: string;

  @TrimLower()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Phone number is required' })
  phone: string;

  @IsString()
  @IsByteLength(0, 72, { message: 'Use a shorter password (at most 72 UTF-8 bytes).' })
  @MinLength(PASSWORD_MIN_LENGTH, { message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters` })
  password: string;

  @IsOptional()
  @Trim()
  @IsString()
  img?: string;

  @IsOptional()
  @IsEnum(AdminRole, { message: 'Role must be admin or superadmin' })
  role?: AdminRole;

  /** Pages the admin may use; null gives every page. Only a superadmin can set this. */
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsArray()
  @ArrayUnique()
  @IsIn(ADMIN_PAGES, { each: true, message: 'Choose valid pages for page access' })
  permissions?: AdminPage[] | null;
}

export class UpdateAdminDto extends PartialType(CreateAdminDto) {}
