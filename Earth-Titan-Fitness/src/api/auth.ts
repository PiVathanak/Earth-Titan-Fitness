import { api } from './http'
import type { Membership, User, UserRole } from '@/types/api'

export type SessionUser = Omit<User, 'password'>

export interface LoginPayload {
  email: string
  password: string
  role?: UserRole
  gymId?: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  branchId?: number
  plan?: string
}

export interface AuthResponse {
  token: string
  accessToken: string
  user: SessionUser
  membership?: Membership
}

export const authApi = {
  login: (payload: LoginPayload) => api.post<AuthResponse>('/auth/login', payload),
  register: (payload: RegisterPayload) => api.post<AuthResponse>('/auth/register', payload),
  me: () => api.get<SessionUser>('/auth/me'),
}
