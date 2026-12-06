import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { USER_ROLES, type UserRole } from '../../users/entities/user.entity.js';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsOptional()
  @IsIn(USER_ROLES)
  role?: UserRole;

  @IsOptional()
  @IsString()
  gymId?: string;
}
