import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import {
  MEMBERSHIP_PLANS,
  type MembershipPlan,
} from '../../memberships/entities/membership.entity.js';
import { PERSON_NAME_REGEX } from '../../users/dto/create-user.dto.js';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @Length(2, 60)
  @Matches(PERSON_NAME_REGEX, {
    message:
      'name may only contain letters, spaces, dots, apostrophes, or hyphens',
  })
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @IsEmail()
  email: string;

  @IsString()
  @Length(6, 72)
  password: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  branchId?: number;

  @IsOptional()
  @IsIn(MEMBERSHIP_PLANS)
  plan?: MembershipPlan;
}
