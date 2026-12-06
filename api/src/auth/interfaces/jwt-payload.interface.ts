import type { Request } from 'express';
import type { UserRole } from '../../users/entities/user.entity.js';

export interface JwtPayload {
  sub: number;
  email: string;
  name: string;
  role: UserRole;
  branchId?: number | null;
}

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  branchId?: number | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
