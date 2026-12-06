import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../../users/entities/user.entity.js';
import { ROLES_KEY } from '../constants.js';

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
