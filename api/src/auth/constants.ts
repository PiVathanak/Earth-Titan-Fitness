export function getJwtSecret(): string {
  return process.env.JWT_SECRET ?? 'earth-titan-super-secret-jwt-key-2026';
}

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
