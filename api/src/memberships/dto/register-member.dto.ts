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
import { ISO_DATE_REGEX } from '../../branches/dto/create-branch.dto.js';
import { PERSON_NAME_REGEX } from '../../users/dto/create-user.dto.js';
import {
  MEMBERSHIP_PLANS,
  MEMBERSHIP_STATUSES,
  type MembershipPlan,
  type MembershipStatus,
} from '../entities/membership.entity.js';
import { MEMBERSHIP_CODE_REGEX } from './create-membership.dto.js';

export class RegisterMemberDto {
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

  @IsOptional()
  @IsString()
  @Length(6, 72)
  password?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  branchId?: number;

  @IsString()
  @Matches(MEMBERSHIP_CODE_REGEX, {
    message: 'membershipCode must match ETF-12345 (ETF- followed by 5 digits)',
  })
  membershipCode: string;

  @IsIn(MEMBERSHIP_PLANS)
  plan: MembershipPlan;

  @IsString()
  @Matches(ISO_DATE_REGEX, {
    message: 'registrationDate must be a valid YYYY-MM-DD date string',
  })
  registrationDate: string;

  @IsString()
  @Matches(ISO_DATE_REGEX, {
    message: 'expirationDate must be a valid YYYY-MM-DD date string',
  })
  expirationDate: string;

  @IsIn(MEMBERSHIP_STATUSES)
  status: MembershipStatus;
}
