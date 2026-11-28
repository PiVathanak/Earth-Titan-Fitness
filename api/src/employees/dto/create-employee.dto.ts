import {
  IsInt,
  IsNotEmpty,
  IsString,
  Length,
  Matches,
  Min,
} from 'class-validator';
import { PERSON_NAME_REGEX } from '../../users/dto/create-user.dto.js';

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty()
  @Length(2, 60)
  @Matches(PERSON_NAME_REGEX, {
    message:
      'name may only contain letters, spaces, dots, apostrophes, or hyphens',
  })
  name: string;

  @IsInt()
  @Min(1)
  branchId: number;
}
